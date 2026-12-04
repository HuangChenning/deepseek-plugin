import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import {
  aggregateCachedWorkspaceTasks,
  createEmptyTaskCache,
  loadTaskCache,
  saveTaskCache,
  syncAgentTasks,
  taskCacheFilePath,
} from '../src/task-cache.js'

test('syncAgentTasks skips agent-task usage on subsequent runs for completed cached tasks', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-mopheus-cache-'))
  try {
    const cachePath = taskCacheFilePath(dir, 'prod')
    const cache = createEmptyTaskCache('prod')
    const usageCalls = []

    const run = async (args) => {
      const cmd = args.join(' ')
      if (cmd.includes('agent-task list')) {
        return {
          ok: true,
          stdout: JSON.stringify({
            tasks: [
              {
                id: 'task-done',
                agentId: 'ag-1',
                statusName: 'completed',
                originUserId: 'u-1',
                requesterId: 'u-1',
                ticketNumber: 562,
                ticketTitle: '交付物归档巡检',
                context: { jobId: 'job-1' },
                resourceTelemetry: { memory: { peakBytes: 256 * 1024 * 1024 }, io: { readBytes: 4096, writeBytes: 819200 } },
                runtimeInfo: { runtimeName: 'claude' },
                createdAt: '2026-12-04T10:00:00+08:00',
                startedAt: '2026-12-04T10:00:01+08:00',
                completedAt: '2026-12-04T10:01:01+08:00',
              },
              {
                id: 'task-running',
                agentId: 'ag-1',
                statusName: 'failed',
                originUserId: 'u-2',
                requesterId: 'u-2',
                ticketNumber: 563,
                ticketTitle: '失败任务样例',
                createdAt: '2026-12-04T14:00:00+08:00',
                startedAt: '2026-12-04T14:00:01+08:00',
                completedAt: '2026-12-04T14:00:11+08:00',
              },
            ],
            hasMore: false,
          }),
        }
      }
      if (cmd.includes('agent-task usage task-done')) {
        usageCalls.push('task-done')
        return {
          ok: true,
          stdout: JSON.stringify([
            {
              model: 'MiniMax-M4',
              inputTokens: 1000,
              outputTokens: 200,
              cacheReadTokens: 8000,
              cacheWriteTokens: 0,
              createdAt: '2026-12-04T10:00:30+08:00',
            },
          ]),
        }
      }
      if (cmd.includes('agent-task usage task-running')) {
        usageCalls.push('task-running')
        return {
          ok: true,
          stdout: JSON.stringify([
            {
              model: 'MiniMax-M3.1-Flash',
              inputTokens: 500,
              outputTokens: 50,
              cacheReadTokens: 2000,
              cacheWriteTokens: 0,
              createdAt: '2026-12-04T14:00:10+08:00',
            },
          ]),
        }
      }
      return { ok: false, stderr: 'unexpected command' }
    }

    const first = await syncAgentTasks({
      run,
      profile: 'prod',
      workspaceId: 'ws-1',
      agentId: 'ag-1',
      sinceDate: '2026-12-03',
      cache,
    })
    assert.equal(first.fetchedUsage, 2)
    assert.deepEqual(usageCalls.sort(), ['task-done', 'task-running'])

    await saveTaskCache(cachePath, cache)
    const reloaded = await loadTaskCache(cachePath, 'prod')

    // 第二次增量同步：先把 task-running 视为仍在运行中测试重拉，再核对任务洞察聚合。
    reloaded.tasks['task-running'].status = 'running'
    usageCalls.length = 0
    const second = await syncAgentTasks({
      run,
      profile: 'prod',
      workspaceId: 'ws-1',
      agentId: 'ag-1',
      sinceDate: '2026-12-03',
      cache: reloaded,
    })
    assert.equal(second.fetchedUsage, 1)
    assert.deepEqual(usageCalls, ['task-running'])

    const agg = aggregateCachedWorkspaceTasks({
      cache: reloaded,
      workspaceId: 'ws-1',
      today: '2026-12-04',
      from7d: '2026-11-28',
      from30d: '2026-11-05',
      synced30dComplete: true,
      agentNameById: new Map([['ag-1', 'MES 企微收件智能体']]),
    })
    assert.equal(agg.hourly.length, 24)
    assert.equal(agg.hourly[10].calls, 1)
    assert.equal(agg.hourly[10].models['MiniMax-M4'].input, 1000)
    assert.equal(agg.hourly[14].calls, 1)
    assert.equal(agg.hourly[14].models['MiniMax-M3.1-Flash'].cacheRead, 2000)
    assert.equal(agg.dailyModels['2026-12-04']['MiniMax-M4'].output, 200)

    const ins30 = agg.taskInsights['30d']
    assert.equal(ins30.summary.taskCount, 2)
    assert.equal(ins30.summary.failedCount, 1)
    assert.equal(ins30.summary.failedInput, 500)
    assert.equal(ins30.summary.sources.scheduled.calls, 1)
    assert.equal(ins30.summary.sources.member.calls, 1)
    assert.equal(ins30.summary.maxPeakMemoryBytes, 256 * 1024 * 1024)
    assert.equal(ins30.userAgents.length, 2)
    assert.equal(ins30.topTasks[0].ticketNumber, 562)
    assert.equal(ins30.topTasks[0].agentName, 'MES 企微收件智能体')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
