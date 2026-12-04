/**
 * Mopheus 环境概览数据采集与聚合。
 *
 * `mopheus workspace list` 返回该 profile 所属的全部 workspace，而 `agent list`、
 * `skill list`、`job list` 与 `usage *` 每次只针对单个 `--workspace-id`。这里按
 * profile 并发采集各 workspace 的只读统计并缓存短时间结果，前端就能在「全部
 * workspace」与「单个 workspace」之间瞬时切换。
 */
import { buildInvocation, runMorpheus, validateProfile } from './morpheus.js'
import {
  aggregateCachedWorkspaceTasks,
  loadTaskCache,
  saveTaskCache,
  syncAgentTasks,
  taskCacheFilePath,
} from './task-cache.js'

export const DEFAULT_OVERVIEW_TTL_MS = 60_000
export const ALL_TIME_START_DATE = '2020-01-01'
const WORKSPACE_CONCURRENCY = 4

/** 格式化本地自然日 `YYYY-MM-DD`，与 CLI `--from` / `--to` 一致。 */
export function formatLocalDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function daysAgo(now, offsetDays) {
  const copy = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  copy.setDate(copy.getDate() - offsetDays)
  return copy
}

export function buildDateWindows(now = new Date()) {
  return {
    today: formatLocalDate(now),
    from7d: formatLocalDate(daysAgo(now, 6)),
    from30d: formatLocalDate(daysAgo(now, 29)),
    fromHeatmap: formatLocalDate(daysAgo(now, 153)),
    fromAll: ALL_TIME_START_DATE,
  }
}

function toFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

/** `mopheus` 对空列表有时输出 `{}` 或 `null`；这里统一归成空数组。 */
export function parseJsonList(stdout) {
  const value = JSON.parse(stdout)
  if (Array.isArray(value)) return value
  if (value === null) return []
  if (typeof value === 'object' && Object.keys(value).length === 0) return []
  throw new Error('expected JSON array')
}

export function parseJsonObject(stdout) {
  const value = JSON.parse(stdout)
  if (value === null) return {}
  if (typeof value === 'object' && !Array.isArray(value)) return value
  throw new Error('expected JSON object')
}

export function summarizeJobs(jobs) {
  let scheduleJobCount = 0
  let activeScheduleJobCount = 0
  let otherJobCount = 0
  for (const job of jobs) {
    if (job?.triggerTypeName === 'schedule') {
      scheduleJobCount += 1
      if (job?.enabled === true) activeScheduleJobCount += 1
    } else {
      otherJobCount += 1
    }
  }
  return { scheduleJobCount, activeScheduleJobCount, otherJobCount }
}

export function normalizeModels(raw) {
  const result = {}
  for (const [modelName, stats] of Object.entries(raw ?? {})) {
    if (stats === null || typeof stats !== 'object') continue
    result[modelName] = {
      input: toFiniteNumber(stats.input),
      output: toFiniteNumber(stats.output),
      cacheRead: toFiniteNumber(stats.cacheReadTokens),
      cacheWrite: toFiniteNumber(stats.cacheWriteTokens),
    }
  }
  return result
}

export function normalizeDaily(rows) {
  return rows
    .filter((row) => typeof row?.date === 'string' && row.date !== '')
    .map((row) => ({
      date: row.date,
      input: toFiniteNumber(row.inputTokens),
      output: toFiniteNumber(row.outputTokens),
      cacheRead: toFiniteNumber(row.cacheReadTokens),
      cacheWrite: toFiniteNumber(row.cacheWriteTokens),
      calls: toFiniteNumber(row.agentTaskCount),
      completed: toFiniteNumber(row.completedAgentTasks),
      failed: toFiniteNumber(row.failedAgentTasks),
      durationMs: toFiniteNumber(row.totalDurationMs),
    }))
}

export function normalizeUsers(rows) {
  return rows
    .filter((row) => row !== null && typeof row === 'object')
    .map((row) => ({
      userId: typeof row.userId === 'string' ? row.userId : '',
      userName: typeof row.userName === 'string' && row.userName.trim() !== ''
        ? row.userName.trim()
        : (typeof row.userId === 'string' && row.userId !== '' ? row.userId : 'Unknown'),
      input: toFiniteNumber(row.inputTokens),
      output: toFiniteNumber(row.outputTokens),
      cacheRead: toFiniteNumber(row.cacheReadTokens),
      cacheWrite: toFiniteNumber(row.cacheWriteTokens),
      calls: toFiniteNumber(row.agentTaskCount),
      completed: toFiniteNumber(row.completedAgentTasks),
      failed: toFiniteNumber(row.failedAgentTasks),
      durationMs: toFiniteNumber(row.totalDurationMs),
    }))
}

export function normalizeAgentUsage(rows, ownerByAgentId = new Map()) {
  return rows
    .filter((row) => row !== null && typeof row === 'object')
    .map((row) => {
      const agentId = typeof row.agentId === 'string' ? row.agentId : ''
      const agentName = typeof row.agentName === 'string' && row.agentName.trim() !== ''
        ? row.agentName.trim()
        : (agentId || 'Unknown')
      return {
        agentId,
        agentName,
        ownerId: ownerByAgentId.get(agentId) ?? '',
        input: toFiniteNumber(row.inputTokens),
        output: toFiniteNumber(row.outputTokens),
        cacheRead: toFiniteNumber(row.cacheReadTokens),
        cacheWrite: toFiniteNumber(row.cacheWriteTokens),
        calls: toFiniteNumber(row.agentTaskCount),
        completed: toFiniteNumber(row.completedAgentTasks),
        failed: toFiniteNumber(row.failedAgentTasks),
        durationMs: toFiniteNumber(row.totalDurationMs),
      }
    })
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

function emptyUsageSlice() {
  return {
    models: { '1d': {}, '7d': {}, '30d': {} },
    daily: [],
    dailyModels: null,
    hourly: [],
    taskInsights: null,
    users: { '1d': [], '7d': [], '30d': [], all: [] },
    agents: { '1d': [], '7d': [], '30d': [], all: [] },
  }
}

async function fetchWorkspaceSnapshot({ run, profile, workspace, windows }) {
  const wsPrefix = ['--workspace-id', workspace.id]
  const exec = (subArgs) => run(buildInvocation(profile, [...wsPrefix, ...subArgs]))

  const [
    agentsRes,
    skillsRes,
    jobsRes,
    dailyRes,
    model1dRes,
    model7dRes,
    model30dRes,
    user1dRes,
    user7dRes,
    user30dRes,
    userAllRes,
    agent1dRes,
    agent7dRes,
    agent30dRes,
    agentAllRes,
  ] = await Promise.all([
    exec(['agent', 'list', '-o', 'json']),
    exec(['skill', 'list', '--per-page', '1', '-o', 'json']),
    exec(['job', 'list', '-o', 'json']),
    exec(['usage', 'daily', '--from', windows.fromAll, '--to', windows.today, '-o', 'json']),
    exec(['usage', 'model', '--from', windows.today, '--to', windows.today, '-o', 'json']),
    exec(['usage', 'model', '--from', windows.from7d, '--to', windows.today, '-o', 'json']),
    exec(['usage', 'model', '--from', windows.from30d, '--to', windows.today, '-o', 'json']),
    exec(['usage', 'user', '--from', windows.today, '--to', windows.today, '-o', 'json']),
    exec(['usage', 'user', '--from', windows.from7d, '--to', windows.today, '-o', 'json']),
    exec(['usage', 'user', '--from', windows.from30d, '--to', windows.today, '-o', 'json']),
    exec(['usage', 'user', '--from', windows.fromAll, '--to', windows.today, '-o', 'json']),
    exec(['usage', 'agent', '--from', windows.today, '--to', windows.today, '-o', 'json']),
    exec(['usage', 'agent', '--from', windows.from7d, '--to', windows.today, '-o', 'json']),
    exec(['usage', 'agent', '--from', windows.from30d, '--to', windows.today, '-o', 'json']),
    exec(['usage', 'agent', '--from', windows.fromAll, '--to', windows.today, '-o', 'json']),
  ])

  const warnings = []
  const parseList = (res, label) => {
    if (res?.ok !== true) {
      warnings.push(label)
      return []
    }
    try {
      return parseJsonList(res.stdout)
    } catch {
      warnings.push(label)
      return []
    }
  }
  const parseObj = (res, label) => {
    if (res?.ok !== true) {
      warnings.push(label)
      return {}
    }
    try {
      return parseJsonObject(res.stdout)
    } catch {
      warnings.push(label)
      return {}
    }
  }

  const agents = parseList(agentsRes, 'agent')
  const ownerByAgentId = new Map()
  for (const agent of agents) {
    if (typeof agent?.id === 'string' && typeof agent?.ownerId === 'string') {
      ownerByAgentId.set(agent.id, agent.ownerId)
    }
  }
  const skillPayload = parseObj(skillsRes, 'skill')
  const skillCount = typeof skillPayload.total === 'number' && Number.isFinite(skillPayload.total)
    ? skillPayload.total
    : (Array.isArray(skillPayload.skills) ? skillPayload.skills.length : 0)
  const jobs = summarizeJobs(parseList(jobsRes, 'job'))

  const usage = emptyUsageSlice()
  usage.daily = normalizeDaily(parseList(dailyRes, 'usage.daily'))
  usage.models['1d'] = normalizeModels(parseObj(model1dRes, 'usage.model'))
  usage.models['7d'] = normalizeModels(parseObj(model7dRes, 'usage.model'))
  usage.models['30d'] = normalizeModels(parseObj(model30dRes, 'usage.model'))
  usage.users['1d'] = normalizeUsers(parseList(user1dRes, 'usage.user'))
  usage.users['7d'] = normalizeUsers(parseList(user7dRes, 'usage.user'))
  usage.users['30d'] = normalizeUsers(parseList(user30dRes, 'usage.user'))
  usage.users.all = normalizeUsers(parseList(userAllRes, 'usage.user'))
  usage.agents['1d'] = normalizeAgentUsage(parseList(agent1dRes, 'usage.agent'), ownerByAgentId)
  usage.agents['7d'] = normalizeAgentUsage(parseList(agent7dRes, 'usage.agent'), ownerByAgentId)
  usage.agents['30d'] = normalizeAgentUsage(parseList(agent30dRes, 'usage.agent'), ownerByAgentId)
  usage.agents.all = normalizeAgentUsage(parseList(agentAllRes, 'usage.agent'), ownerByAgentId)

  return {
    summary: {
      id: workspace.id,
      name: typeof workspace.name === 'string' && workspace.name !== '' ? workspace.name : workspace.id,
      slug: typeof workspace.slug === 'string' ? workspace.slug : '',
      agentCount: agents.length,
      skillCount,
      ...jobs,
      partial: warnings.length > 0,
    },
    usage,
  }
}

export function createOverviewFetcher({
  binary,
  timeoutMs,
  ttlMs = DEFAULT_OVERVIEW_TTL_MS,
  run = (args) => runMorpheus(binary, args, { timeoutMs }),
  now = () => new Date(),
  cacheDir = null,
  inlineTodayUsageLimit = 120,
  backgroundSync = true,
} = {}) {
  const cache = new Map()
  const inflight = new Map()
  const taskCaches = new Map()
  const saveChains = new Map()
  const bgSyncStates = new Map()

  async function ensureTaskCache(profile) {
    if (typeof cacheDir !== 'string' || cacheDir === '') return null
    let promise = taskCaches.get(profile)
    if (promise === undefined) {
      promise = loadTaskCache(taskCacheFilePath(cacheDir, profile), profile)
      taskCaches.set(profile, promise)
    }
    return promise
  }

  function persistTaskCache(profile, taskCache) {
    if (typeof cacheDir !== 'string' || cacheDir === '' || taskCache === null) return Promise.resolve()
    const filePath = taskCacheFilePath(cacheDir, profile)
    const prev = saveChains.get(profile) ?? Promise.resolve()
    const next = prev.catch(() => {}).then(() => saveTaskCache(filePath, taskCache))
    saveChains.set(profile, next)
    return next
  }

  function isAgentSyncedSince(taskCache, agentId, sinceDate) {
    const syncedFrom = taskCache?.agents?.[agentId]?.syncedFromDate
    return typeof syncedFrom === 'string' && syncedFrom !== '' && syncedFrom <= sinceDate
  }

  function collectActiveAgentPairs(workspaces, byWorkspace, windowKey) {
    const pairs = []
    const seen = new Set()
    for (const ws of workspaces) {
      const agentRows = byWorkspace[ws.id]?.agents?.[windowKey] ?? []
      for (const ag of agentRows) {
        if ((ag.calls ?? 0) <= 0 || !ag.agentId || ag.agentId === 'internal') continue
        const pairKey = `${ws.id}:${ag.agentId}`
        if (seen.has(pairKey)) continue
        seen.add(pairKey)
        pairs.push({ workspaceId: ws.id, agentId: ag.agentId })
      }
    }
    return pairs
  }

  function buildAgentNameMap(byWorkspace, workspaceId) {
    const map = new Map()
    const lists = [
      byWorkspace[workspaceId]?.agents?.all ?? [],
      byWorkspace[workspaceId]?.agents?.['30d'] ?? [],
      byWorkspace[workspaceId]?.agents?.['1d'] ?? [],
    ]
    for (const rows of lists) {
      for (const ag of rows) {
        if (ag?.agentId && ag?.agentName && !map.has(ag.agentId)) {
          map.set(ag.agentId, ag.agentName)
        }
      }
    }
    return map
  }

  function applyCachedTasksToByWorkspace(taskCache, workspaces, byWorkspace, windows) {
    for (const ws of workspaces) {
      const active30d = (byWorkspace[ws.id]?.agents?.['30d'] ?? [])
        .filter((ag) => (ag.calls ?? 0) > 0 && ag.agentId && ag.agentId !== 'internal')
      const synced30dComplete = active30d.every((ag) => isAgentSyncedSince(taskCache, ag.agentId, windows.from30d))
      const aggregated = aggregateCachedWorkspaceTasks({
        cache: taskCache,
        workspaceId: ws.id,
        today: windows.today,
        from7d: windows.from7d,
        from30d: windows.from30d,
        synced30dComplete,
        agentNameById: buildAgentNameMap(byWorkspace, ws.id),
      })
      byWorkspace[ws.id].hourly = aggregated.hourly
      byWorkspace[ws.id].dailyModels = aggregated.dailyModels
      byWorkspace[ws.id].taskInsights = aggregated.taskInsights
    }
  }

  function scheduleHistoryBackfill(profile, taskCache, targets, windows) {
    if (!backgroundSync || targets.length === 0) return false
    const pendingTargets = targets.filter((t) => !isAgentSyncedSince(taskCache, t.agentId, windows.from30d))
    if (pendingTargets.length === 0) return false

    const existing = bgSyncStates.get(profile)
    if (existing !== undefined && existing.running) return true

    const controller = new AbortController()
    const state = { running: true, controller, promise: null }
    bgSyncStates.set(profile, state)

    state.promise = (async () => {
      try {
        await mapWithConcurrency(pendingTargets, 2, async ({ workspaceId, agentId }) => {
          if (controller.signal.aborted) return
          await syncAgentTasks({
            run,
            profile,
            workspaceId,
            agentId,
            sinceDate: windows.from30d,
            cache: taskCache,
            onDirty: () => persistTaskCache(profile, taskCache),
            signal: controller.signal,
          })
        })
        await persistTaskCache(profile, taskCache)
        // 30 天历史任务补全后清掉概览短缓存，下一次请求立即拿到完整按日模型分布。
        cache.delete(profile)
      } finally {
        state.running = false
      }
    })()
    return true
  }

  async function computeOverview(profile) {
    const windows = buildDateWindows(now())
    const taskCachePromise = ensureTaskCache(profile)
    const wsRes = await run(buildInvocation(profile, ['workspace', 'list', '-o', 'json']))
    if (wsRes?.ok !== true) {
      return {
        ok: false,
        profile,
        code: wsRes?.code ?? 'overviewFailed',
        error: wsRes?.error || wsRes?.stderr || '读取 workspace 列表失败',
      }
    }

    let rawWorkspaces
    try {
      rawWorkspaces = parseJsonList(wsRes.stdout)
    } catch {
      return {
        ok: false,
        profile,
        code: 'badWorkspaceList',
        error: 'mopheus workspace list 返回了非 JSON 输出',
      }
    }

    const workspacesList = rawWorkspaces.filter((item) => typeof item?.id === 'string' && item.id !== '')
    const snapshots = await mapWithConcurrency(
      workspacesList,
      WORKSPACE_CONCURRENCY,
      (workspace) => fetchWorkspaceSnapshot({ run, profile, workspace, windows }),
    )

    const workspaces = []
    const byWorkspace = {}
    for (const snap of snapshots) {
      workspaces.push(snap.summary)
      byWorkspace[snap.summary.id] = snap.usage
    }

    const taskCache = await taskCachePromise
    let taskSync = {
      enabled: false,
      todayComplete: false,
      history30dComplete: false,
      syncing: false,
      cachedTasks: 0,
    }
    if (taskCache !== null) {
      const todaySince = formatLocalDate(daysAgo(now(), 1))
      const todayTargets = collectActiveAgentPairs(workspaces, byWorkspace, '1d')
      let budget = inlineTodayUsageLimit
      let anyDirty = false
      await mapWithConcurrency(todayTargets, 3, async ({ workspaceId, agentId }) => {
        if (budget <= 0) return
        const alloc = Math.min(budget, 40)
        budget -= alloc
        const res = await syncAgentTasks({
          run,
          profile,
          workspaceId,
          agentId,
          sinceDate: todaySince,
          cache: taskCache,
          maxUsageFetches: alloc,
        })
        if (res.fetchedUsage > 0) anyDirty = true
        const unused = Math.max(0, alloc - res.fetchedUsage)
        budget += unused
      })
      if (anyDirty) await persistTaskCache(profile, taskCache)

      applyCachedTasksToByWorkspace(taskCache, workspaces, byWorkspace, windows)

      const targets30d = collectActiveAgentPairs(workspaces, byWorkspace, '30d')
      const todayComplete = todayTargets.every((t) => isAgentSyncedSince(taskCache, t.agentId, todaySince))
      const history30dComplete = targets30d.every((t) => isAgentSyncedSince(taskCache, t.agentId, windows.from30d))
      const syncing = scheduleHistoryBackfill(profile, taskCache, targets30d, windows)

      taskSync = {
        enabled: true,
        todayComplete,
        history30dComplete,
        syncing,
        cachedTasks: Object.keys(taskCache.tasks).length,
      }
    }

    return {
      ok: true,
      profile,
      fetchedAt: now().toISOString(),
      windows,
      workspaces,
      byWorkspace,
      taskSync,
    }
  }

  async function getOverview({ profile, force = false } = {}) {
    validateProfile(profile)
    const nowMs = now().getTime()
    if (!force && ttlMs > 0) {
      const cached = cache.get(profile)
      if (cached !== undefined && nowMs - cached.storedAtMs < ttlMs) {
        return { ...cached.payload, fromCache: true }
      }
    }

    let pending = inflight.get(profile)
    if (pending === undefined) {
      pending = computeOverview(profile).finally(() => {
        inflight.delete(profile)
      })
      inflight.set(profile, pending)
    }

    const payload = await pending
    if (payload.ok === true && ttlMs > 0) {
      cache.set(profile, { storedAtMs: now().getTime(), payload })
    }
    return { ...payload, fromCache: false }
  }

  getOverview.dispose = () => {
    for (const state of bgSyncStates.values()) {
      state.controller.abort()
    }
    bgSyncStates.clear()
  }

  return getOverview
}
