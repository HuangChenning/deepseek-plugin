import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { handleOverview } from '../src/index.js'
import {
  buildDateWindows,
  createOverviewFetcher,
  parseJsonList,
  summarizeJobs,
} from '../src/overview.js'

test('buildDateWindows calculates inclusive local calendar boundaries', () => {
  const now = new Date(2026, 11, 4, 18, 30, 0) // 2026-12-04
  assert.deepEqual(buildDateWindows(now), {
    today: '2026-12-04',
    from7d: '2026-11-28',
    from30d: '2026-11-05',
    fromHeatmap: '2026-07-04',
    fromAll: '2020-01-01',
  })
})

test('parseJsonList treats empty object {} and null as empty arrays', () => {
  assert.deepEqual(parseJsonList('[]'), [])
  assert.deepEqual(parseJsonList('{}\n'), [])
  assert.deepEqual(parseJsonList('null'), [])
  assert.deepEqual(parseJsonList('[{"id":"1"}]'), [{ id: '1' }])
  assert.throws(() => parseJsonList('{"unexpected":1}'))
})

test('summarizeJobs distinguishes active scheduled jobs from other triggers', () => {
  assert.deepEqual(summarizeJobs([
    { triggerTypeName: 'schedule', enabled: true },
    { triggerTypeName: 'schedule', enabled: false },
    { triggerTypeName: 'schedule', enabled: true },
    { triggerTypeName: 'webhook', enabled: true },
  ]), {
    scheduleJobCount: 3,
    activeScheduleJobCount: 2,
    otherJobCount: 1,
  })
})

test('createOverviewFetcher aggregates multi-workspace telemetry and caches per profile', async () => {
  const calls = []
  let nowMs = new Date(2026, 11, 4, 12, 0, 0).getTime()

  const run = async (args) => {
    calls.push(args)
    const cmd = args.join(' ')
    if (cmd === '--profile prod workspace list -o json') {
      return {
        ok: true,
        stdout: JSON.stringify([
          { id: 'ws-1', name: 'Alpha', slug: 'alpha' },
          { id: 'ws-2', name: 'Beta', slug: 'beta' },
        ]),
      }
    }
    if (cmd.includes('--workspace-id ws-1 agent list')) {
      return { ok: true, stdout: JSON.stringify([{ id: 'a1', ownerId: 'u1' }, { id: 'a2', ownerId: 'u2' }]) }
    }
    if (cmd.includes('--workspace-id ws-2 agent list')) {
      return { ok: true, stdout: JSON.stringify([{ id: 'a3' }]) }
    }
    if (cmd.includes('--workspace-id ws-1 skill list')) {
      return { ok: true, stdout: JSON.stringify({ total: 14, skills: [{ id: 's1' }] }) }
    }
    if (cmd.includes('--workspace-id ws-2 skill list')) {
      return { ok: true, stdout: JSON.stringify({ total: 6, skills: [{ id: 's2' }] }) }
    }
    if (cmd.includes('--workspace-id ws-1 job list')) {
      return {
        ok: true,
        stdout: JSON.stringify([
          { triggerTypeName: 'schedule', enabled: true },
          { triggerTypeName: 'schedule', enabled: false },
        ]),
      }
    }
    if (cmd.includes('--workspace-id ws-2 job list')) {
      // 模拟真实 CLI：无任务时输出 {}。
      return { ok: true, stdout: '{}\n' }
    }
    if (cmd.includes('--workspace-id ws-1 usage daily')) {
      return {
        ok: true,
        stdout: JSON.stringify([
          {
            date: '2026-12-04',
            inputTokens: 100,
            outputTokens: 50,
            cacheReadTokens: 200,
            cacheWriteTokens: 10,
            agentTaskCount: 4,
            completedAgentTasks: 3,
            failedAgentTasks: 1,
            totalDurationMs: 5000,
          },
        ]),
      }
    }
    if (cmd.includes('--workspace-id ws-2 usage daily')) {
      return { ok: false, code: 1, stderr: 'forbidden' }
    }
    if (cmd.includes('--workspace-id ws-1 usage model --from 2026-12-04 --to 2026-12-04')) {
      return {
        ok: true,
        stdout: JSON.stringify({
          'deepseek-flash': { input: 100, output: 50, cacheReadTokens: 200, cacheWriteTokens: 10 },
        }),
      }
    }
    if (cmd.includes('usage model')) {
      return {
        ok: true,
        stdout: JSON.stringify({
          'MiniMax-M3': { input: 500, output: 100, cacheReadTokens: 0, cacheWriteTokens: 0 },
        }),
      }
    }
    if (cmd.includes('--workspace-id ws-1 usage user')) {
      return {
        ok: true,
        stdout: JSON.stringify([
          {
            userId: 'u1',
            userName: 'Alice',
            inputTokens: 300,
            outputTokens: 120,
            cacheReadTokens: 50,
            cacheWriteTokens: 0,
            agentTaskCount: 5,
            completedAgentTasks: 5,
            failedAgentTasks: 0,
            totalDurationMs: 9000,
          },
        ]),
      }
    }
    if (cmd.includes('usage user')) return { ok: true, stdout: '[]' }
    if (cmd.includes('--workspace-id ws-1 usage agent')) {
      return {
        ok: true,
        stdout: JSON.stringify([
          {
            agentId: 'a1',
            agentName: 'HelperBot',
            inputTokens: 300,
            outputTokens: 120,
            cacheReadTokens: 50,
            cacheWriteTokens: 0,
            agentTaskCount: 5,
            completedAgentTasks: 5,
            failedAgentTasks: 0,
            totalDurationMs: 9000,
          },
        ]),
      }
    }
    if (cmd.includes('usage agent')) return { ok: true, stdout: '[]' }
    return { ok: true, stdout: '[]' }
  }

  const getOverview = createOverviewFetcher({
    ttlMs: 60_000,
    run,
    now: () => new Date(nowMs),
  })

  const first = await getOverview({ profile: 'prod' })
  assert.equal(first.ok, true)
  assert.equal(first.fromCache, false)
  assert.equal(first.workspaces.length, 2)
  assert.deepEqual(first.workspaces[0], {
    id: 'ws-1',
    name: 'Alpha',
    slug: 'alpha',
    agentCount: 2,
    skillCount: 14,
    scheduleJobCount: 2,
    activeScheduleJobCount: 1,
    otherJobCount: 0,
    partial: false,
  })
  assert.equal(first.workspaces[1].scheduleJobCount, 0)
  assert.equal(first.workspaces[1].partial, true)
  assert.equal(first.byWorkspace['ws-1'].models['1d']['deepseek-flash'].input, 100)
  assert.equal(first.byWorkspace['ws-1'].users['30d'][0].userName, 'Alice')
  assert.equal(first.byWorkspace['ws-1'].users.all[0].userName, 'Alice')
  assert.equal(first.byWorkspace['ws-1'].agents['30d'][0].agentName, 'HelperBot')
  assert.equal(first.byWorkspace['ws-1'].agents.all[0].agentName, 'HelperBot')
  assert.equal(first.byWorkspace['ws-1'].agents['30d'][0].ownerId, 'u1')

  const callsAfterFirst = calls.length
  const cached = await getOverview({ profile: 'prod' })
  assert.equal(cached.fromCache, true)
  assert.equal(calls.length, callsAfterFirst, '缓存命中时不应重复调用 CLI')

  const refreshed = await getOverview({ profile: 'prod', force: true })
  assert.equal(refreshed.fromCache, false)
  assert.ok(calls.length > callsAfterFirst, 'force=true 应绕过缓存')

  nowMs += 61_000
  const expired = await getOverview({ profile: 'prod' })
  assert.equal(expired.fromCache, false)
})

test('createOverviewFetcher surfaces workspace list failure and validates profile', async () => {
  const getOverview = createOverviewFetcher({
    run: async () => ({ ok: false, code: 'binaryMissing', error: 'missing' }),
  })
  await assert.rejects(() => getOverview({ profile: '../bad' }), (err) => err.code === 'invalidProfile')

  const failed = await getOverview({ profile: 'default' })
  assert.equal(failed.ok, false)
  assert.equal(failed.code, 'binaryMissing')
})

test('handleOverview validates method, profile param, and refresh flag', async () => {
  const mockResponse = () => {
    const out = { status: null, body: null }
    return {
      out,
      res: {
        writeHead(status) { out.status = status },
        end(text) { out.body = JSON.parse(text) },
      },
    }
  }

  const badMethod = mockResponse()
  await handleOverview({ method: 'POST', url: '/api/dsh-mopheus/overview?profile=prod' }, badMethod.res, async () => ({}))
  assert.equal(badMethod.out.status, 405)

  const badProfile = mockResponse()
  await handleOverview({ method: 'GET', url: '/api/dsh-mopheus/overview?profile=' }, badProfile.res, async () => ({}))
  assert.equal(badProfile.out.status, 400)
  assert.equal(badProfile.out.body.code, 'invalidProfile')

  const calls = []
  const valid = mockResponse()
  await handleOverview(
    { method: 'GET', url: '/api/dsh-mopheus/overview?profile=prod&refresh=1' },
    valid.res,
    async (opts) => {
      calls.push(opts)
      return { ok: true, workspaces: [] }
    },
  )
  assert.equal(calls.length > 0, true)
  const valid2 = mockResponse()
  await handleOverview(
    { method: 'GET', url: '/api/dsh-mopheus/overview?profile=prod&refresh=1' },
    valid2.res,
    async (opts) => {
      calls.push(opts)
      return { ok: true, workspaces: [] }
    },
  )
  assert.equal(valid2.out.status, 200)
})

test('createOverviewFetcher syncs today tasks into hourly buckets when cacheDir is provided', async () => {
  const cacheDir = await mkdtemp(join(tmpdir(), 'dsh-mopheus-ov-'))
  try {
    const run = async (args) => {
      const cmd = args.join(' ')
      if (cmd === '--profile prod workspace list -o json') {
        return { ok: true, stdout: JSON.stringify([{ id: 'ws-1', name: 'Alpha' }]) }
      }
      if (cmd.includes('agent list')) {
        return { ok: true, stdout: JSON.stringify([{ id: 'ag-1', ownerId: 'u-1' }]) }
      }
      if (cmd.includes('skill list')) return { ok: true, stdout: JSON.stringify({ total: 1 }) }
      if (cmd.includes('job list')) return { ok: true, stdout: '[]' }
      if (cmd.includes('usage daily')) return { ok: true, stdout: '[]' }
      if (cmd.includes('usage model')) return { ok: true, stdout: '{}' }
      if (cmd.includes('usage user')) return { ok: true, stdout: '[]' }
      if (cmd.includes('usage agent')) {
        return {
          ok: true,
          stdout: JSON.stringify([{ agentId: 'ag-1', agentName: 'BotA', inputTokens: 100, outputTokens: 20, cacheReadTokens: 0, cacheWriteTokens: 0, agentTaskCount: 1, completedAgentTasks: 1, failedAgentTasks: 0, totalDurationMs: 500 }]),
        }
      }
      if (cmd.includes('agent-task list')) {
        return {
          ok: true,
          stdout: JSON.stringify({
            tasks: [{
              id: 't-1',
              agentId: 'ag-1',
              statusName: 'completed',
              createdAt: '2026-12-04T09:15:00+08:00',
              startedAt: '2026-12-04T09:15:01+08:00',
              completedAt: '2026-12-04T09:15:05+08:00',
            }],
            hasMore: false,
          }),
        }
      }
      if (cmd.includes('agent-task usage t-1')) {
        return {
          ok: true,
          stdout: JSON.stringify([{
            model: 'MiniMax-M4',
            inputTokens: 100,
            outputTokens: 20,
            cacheReadTokens: 0,
            cacheWriteTokens: 0,
            createdAt: '2026-12-04T09:15:03+08:00',
          }]),
        }
      }
      return { ok: true, stdout: '[]' }
    }

    const getOverview = createOverviewFetcher({
      ttlMs: 0,
      run,
      now: () => new Date(2026, 11, 4, 12, 0, 0),
      cacheDir,
      backgroundSync: false,
    })
    const res = await getOverview({ profile: 'prod' })
    assert.equal(res.ok, true)
    assert.equal(res.taskSync.enabled, true)
    assert.equal(res.taskSync.cachedTasks, 1)
    assert.equal(res.byWorkspace['ws-1'].hourly.length, 24)
    assert.equal(res.byWorkspace['ws-1'].hourly[9].models['MiniMax-M4'].input, 100)
    getOverview.dispose()
  } finally {
    await rm(cacheDir, { recursive: true, force: true })
  }
})
