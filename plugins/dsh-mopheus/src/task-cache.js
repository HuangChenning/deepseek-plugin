/**
 * Mopheus 任务级 Token 明细增量缓存（按 Profile 持久化到 ~/.dsh/storages/dsh-mopheus）。
 *
 * - `mopheus agent-task list` 返回任务发起人、状态、起止时间戳（精确到毫秒）；
 * - `mopheus agent-task usage <id>` 返回每次模型调用的 `model`、四项 Token 与 `createdAt`。
 * - 已进入终态（completed / failed / cancelled 等）且已拉取 usage 的任务不可变，永久落盘缓存；
 *   后续刷新只增量拉取新增或未结束任务，并在本地聚合出当日 24 小时分模型分布与 30 天按日分模型分布。
 */
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import { buildInvocation, validateProfile } from './morpheus.js'

const CACHE_VERSION = 1
const PER_PAGE = 100
const MAX_PAGES_PER_AGENT = 50
const USAGE_CONCURRENCY = 6
export const TERMINAL_STATUSES = new Set([
  'completed',
  'failed',
  'cancelled',
  'canceled',
  'timed_out',
  'timeout',
])

function toFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

export function formatLocalDateFromIso(isoText) {
  if (typeof isoText !== 'string' || isoText === '') return ''
  const parsed = new Date(isoText)
  if (Number.isNaN(parsed.getTime())) return ''
  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function localHourFromIso(isoText) {
  if (typeof isoText !== 'string' || isoText === '') return -1
  const parsed = new Date(isoText)
  if (Number.isNaN(parsed.getTime())) return -1
  return parsed.getHours()
}

export function computeDurationMs(startedAt, completedAt) {
  if (typeof startedAt !== 'string' || typeof completedAt !== 'string') return 0
  const startMs = Date.parse(startedAt)
  const endMs = Date.parse(completedAt)
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return 0
  return Math.max(0, endMs - startMs)
}

export function taskCacheFilePath(cacheDir, profile) {
  validateProfile(profile)
  return join(cacheDir, `task-usage-${profile}.json`)
}

export function createEmptyTaskCache(profile) {
  return {
    version: CACHE_VERSION,
    profile,
    agents: {},
    tasks: {},
  }
}

export async function loadTaskCache(cachePath, profile) {
  try {
    const raw = await readFile(cachePath, 'utf8')
    const parsed = JSON.parse(raw)
    if (
      parsed !== null
      && typeof parsed === 'object'
      && parsed.version === CACHE_VERSION
      && parsed.tasks !== null
      && typeof parsed.tasks === 'object'
      && !Array.isArray(parsed.tasks)
    ) {
      return {
        version: CACHE_VERSION,
        profile,
        agents: parsed.agents !== null && typeof parsed.agents === 'object' && !Array.isArray(parsed.agents)
          ? parsed.agents
          : {},
        tasks: parsed.tasks,
      }
    }
  } catch {
    // 缓存文件不存在或损坏时安全回退为空缓存。
  }
  return createEmptyTaskCache(profile)
}

export async function saveTaskCache(cachePath, cache) {
  await mkdir(dirname(cachePath), { recursive: true })
  const tmpPath = `${cachePath}.tmp-${process.pid}`
  await writeFile(tmpPath, `${JSON.stringify(cache)}\n`, 'utf8')
  await rename(tmpPath, cachePath)
}

function parseTaskListPayload(stdout) {
  const value = JSON.parse(stdout)
  if (Array.isArray(value)) {
    return { tasks: value, hasMore: false }
  }
  if (value !== null && typeof value === 'object') {
    const tasks = Array.isArray(value.tasks) ? value.tasks : []
    return { tasks, hasMore: value.hasMore === true }
  }
  throw new Error('unexpected task list payload')
}

function parseTaskUsagePayload(stdout) {
  const value = JSON.parse(stdout)
  if (Array.isArray(value)) return value
  if (value === null || (typeof value === 'object' && Object.keys(value).length === 0)) return []
  throw new Error('unexpected task usage payload')
}

function normalizeUsageRows(rows, fallbackCreatedAt) {
  return rows
    .filter((row) => row !== null && typeof row === 'object')
    .map((row) => ({
      model: typeof row.model === 'string' && row.model.trim() !== '' ? row.model.trim() : 'Unknown',
      input: toFiniteNumber(row.inputTokens),
      output: toFiniteNumber(row.outputTokens),
      cacheRead: toFiniteNumber(row.cacheReadTokens),
      cacheWrite: toFiniteNumber(row.cacheWriteTokens),
      createdAt: typeof row.createdAt === 'string' && row.createdAt !== '' ? row.createdAt : fallbackCreatedAt,
    }))
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length)
  let nextIndex = 0
  async function runWorker() {
    while (nextIndex < items.length) {
      const current = nextIndex
      nextIndex += 1
      results[current] = await worker(items[current], current)
    }
  }
  const count = Math.min(Math.max(1, limit), Math.max(1, items.length))
  await Promise.all(Array.from({ length: count }, () => runWorker()))
  return results
}

function isImmutableCachedTask(entry) {
  return entry !== undefined
    && entry !== null
    && entry.usageFetched === true
    && TERMINAL_STATUSES.has(entry.status)
}

/**
 * 为指定智能体拉取 `sinceDate` 之后的新增或未终态任务，并补齐缺失的 `agent-task usage`。
 */
export async function syncAgentTasks({
  run,
  profile,
  workspaceId,
  agentId,
  sinceDate,
  cache,
  maxUsageFetches = Infinity,
  onDirty,
  signal,
}) {
  const prevAgentMeta = cache.agents[agentId] ?? {}
  const prevSyncedFrom = typeof prevAgentMeta.syncedFromDate === 'string' ? prevAgentMeta.syncedFromDate : ''
  const alreadyCoveredRange = prevSyncedFrom !== '' && prevSyncedFrom <= sinceDate

  const pendingTaskIds = []
  let reachedSinceCutoff = false

  for (let page = 1; page <= MAX_PAGES_PER_AGENT; page += 1) {
    if (signal?.aborted) break
    const res = await run(buildInvocation(profile, [
      '--workspace-id',
      workspaceId,
      'agent-task',
      'list',
      '--agent-id',
      agentId,
      '--page',
      String(page),
      '--per-page',
      String(PER_PAGE),
      '-o',
      'json',
    ]))
    if (res?.ok !== true) return { ok: false, fetchedUsage: 0, partial: true }

    let payload
    try {
      payload = parseTaskListPayload(res.stdout)
    } catch {
      return { ok: false, fetchedUsage: 0, partial: true }
    }

    if (payload.tasks.length === 0) {
      reachedSinceCutoff = true
      break
    }

    let hitKnownTail = false
    let hitDateCutoff = false

    for (const task of payload.tasks) {
      if (typeof task?.id !== 'string' || task.id === '') continue
      const createdAt = typeof task.createdAt === 'string' ? task.createdAt : ''
      const taskDate = formatLocalDateFromIso(createdAt)
      if (sinceDate !== '' && taskDate !== '' && taskDate < sinceDate) {
        hitDateCutoff = true
        break
      }

      const existing = cache.tasks[task.id]
      const status = typeof task.statusName === 'string' ? task.statusName : ''
      const immutable = isImmutableCachedTask(existing) && status === existing.status

      cache.tasks[task.id] = {
        id: task.id,
        workspaceId,
        agentId: typeof task.agentId === 'string' && task.agentId !== '' ? task.agentId : agentId,
        originUserId: typeof task.originUserId === 'string' ? task.originUserId : '',
        requesterId: typeof task.requesterId === 'string' ? task.requesterId : '',
        jobId: typeof task.context?.jobId === 'string' ? task.context.jobId : '',
        status,
        createdAt,
        startedAt: typeof task.startedAt === 'string' ? task.startedAt : '',
        completedAt: typeof task.completedAt === 'string' ? task.completedAt : '',
        durationMs: computeDurationMs(task.startedAt, task.completedAt),
        usage: Array.isArray(existing?.usage) ? existing.usage : [],
        usageFetched: existing?.usageFetched === true && TERMINAL_STATUSES.has(status) && status === existing.status,
      }

      if (!immutable) {
        pendingTaskIds.push(task.id)
      } else if (alreadyCoveredRange) {
        // 列表按 createdAt 倒序返回；遇到已终态且之前已同步到更早日期的任务即可提前停止翻页。
        hitKnownTail = true
      }
    }

    if (hitDateCutoff) {
      reachedSinceCutoff = true
      break
    }
    if (hitKnownTail && pendingTaskIds.length === 0) {
      reachedSinceCutoff = true
      break
    }
    if (!payload.hasMore || payload.tasks.length < PER_PAGE) {
      reachedSinceCutoff = true
      break
    }
  }

  let fetchedUsage = 0
  let usageIncomplete = false
  const toFetch = pendingTaskIds.slice(0, Math.max(0, maxUsageFetches))
  if (toFetch.length < pendingTaskIds.length) usageIncomplete = true

  const CHUNK_SIZE = 24
  for (let i = 0; i < toFetch.length; i += CHUNK_SIZE) {
    if (signal?.aborted) {
      usageIncomplete = true
      break
    }
    const chunk = toFetch.slice(i, i + CHUNK_SIZE)
    await mapWithConcurrency(chunk, USAGE_CONCURRENCY, async (taskId) => {
      if (signal?.aborted) return
      const res = await run(buildInvocation(profile, [
        '--workspace-id',
        workspaceId,
        'agent-task',
        'usage',
        taskId,
        '-o',
        'json',
      ]))
      if (res?.ok !== true) {
        usageIncomplete = true
        return
      }
      try {
        const rows = parseTaskUsagePayload(res.stdout)
        const taskRec = cache.tasks[taskId]
        if (taskRec) {
          const fallbackTs = taskRec.completedAt || taskRec.startedAt || taskRec.createdAt
          taskRec.usage = normalizeUsageRows(rows, fallbackTs)
          taskRec.usageFetched = true
          fetchedUsage += 1
        }
      } catch {
        usageIncomplete = true
      }
    })
    if (typeof onDirty === 'function') await onDirty()
  }

  if (reachedSinceCutoff && !usageIncomplete && sinceDate !== '') {
    const nextSyncedFrom = prevSyncedFrom === '' || sinceDate < prevSyncedFrom ? sinceDate : prevSyncedFrom
    cache.agents[agentId] = {
      syncedFromDate: nextSyncedFrom,
      lastSyncedAt: new Date().toISOString(),
    }
  }

  return {
    ok: !usageIncomplete,
    fetchedUsage,
    partial: !reachedSinceCutoff || usageIncomplete,
  }
}

function addModelStats(bucket, usageRow) {
  const prev = bucket[usageRow.model] ?? { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
  prev.input += usageRow.input ?? 0
  prev.output += usageRow.output ?? 0
  prev.cacheRead += usageRow.cacheRead ?? 0
  prev.cacheWrite += usageRow.cacheWrite ?? 0
  bucket[usageRow.model] = prev
}

/**
 * 从本地缓存中的任务明细聚合：
 * 1) `hourly`: 今日 00~23 时分模型用量与调用数；
 * 2) `dailyModels`: 仅当该工作区 30 天内活跃智能体全部同步完整时输出按日分模型统计。
 */
export function aggregateCachedWorkspaceTasks({
  cache,
  workspaceId,
  today,
  from30d,
  synced30dComplete = false,
}) {
  const hourly = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    calls: 0,
    models: {},
  }))
  const dailyModels = synced30dComplete ? {} : null

  for (const task of Object.values(cache.tasks)) {
    if (task?.workspaceId !== workspaceId) continue
    if (task.usageFetched !== true || !Array.isArray(task.usage)) continue

    const primaryTs = task.startedAt || task.createdAt || task.completedAt
    const primaryDate = formatLocalDateFromIso(primaryTs)
    const primaryHour = localHourFromIso(primaryTs)
    if (primaryDate === today && primaryHour >= 0 && primaryHour < 24) {
      hourly[primaryHour].calls += 1
    }

    for (const usageRow of task.usage) {
      const ts = usageRow.createdAt || primaryTs
      const dayKey = formatLocalDateFromIso(ts)
      const hour = localHourFromIso(ts)
      if (dayKey === today && hour >= 0 && hour < 24) {
        addModelStats(hourly[hour].models, usageRow)
      }
      if (dailyModels !== null && dayKey >= from30d && dayKey <= today) {
        if (dailyModels[dayKey] === undefined) dailyModels[dayKey] = {}
        addModelStats(dailyModels[dayKey], usageRow)
      }
    }
  }

  return { hourly, dailyModels }
}
