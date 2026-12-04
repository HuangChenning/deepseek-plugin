import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { test } from 'node:test'

import {
  buildGuardUpdateInvocation,
  fetchGuardConfig,
  fetchGuardTargets,
  normalizeGuardConfig,
  nsToDurationStr,
  updateGuardConfig,
} from '../src/guard.js'
import { handleGuardConfig, handleGuardTargets } from '../src/index.js'

test('nsToDurationStr formats nanosecond durations into Go duration strings', () => {
  assert.equal(nsToDurationStr(0), '0s')
  assert.equal(nsToDurationStr(30_000_000_000), '30s')
  assert.equal(nsToDurationStr(60_000_000_000), '1m')
  assert.equal(nsToDurationStr(300_000_000_000), '5m')
  assert.equal(nsToDurationStr(3_600_000_000_000), '1h')
  assert.equal(nsToDurationStr(90_000_000_000), '1m30s')
})

test('normalizeGuardConfig preserves numeric limits, durations, booleans, and tier sources', () => {
  const normalized = normalizeGuardConfig({
    enabled: true,
    perTaskMaxNetTokens: 2500000,
    grace: 60_000_000_000,
    burnRateWindow: 300_000_000_000,
    idleTimeout: 3_600_000_000_000,
    tokenAlarmRatio: 0.8,
    sources: {
      net_tokens: { tier: 'tier3_runtime', source: 'Runtime Override' },
    },
  })
  assert.equal(normalized.values.enabled, true)
  assert.equal(normalized.values.perTaskMaxNetTokens, 2500000)
  assert.equal(normalized.values.grace, '1m')
  assert.equal(normalized.values.burnRateWindow, '5m')
  assert.equal(normalized.values.idleTimeout, '1h')
  assert.equal(normalized.values.tokenAlarmRatio, 0.8)
  assert.equal(normalized.sources.net_tokens.tier, 'tier3_runtime')
  assert.equal(normalized.sources.net_tokens.source, 'Runtime Override')
})

test('buildGuardUpdateInvocation validates allowlisted flags and builds runtime/agent scoped commands', () => {
  const built = buildGuardUpdateInvocation({
    profile: 'default',
    workspaceId: 'ws-1',
    runtimeId: '6a0bd9d4-ee80-432e-aeb7-368da09c6d2e',
    patch: {
      perTaskMaxNetTokens: 2500000,
      enabled: false,
      grace: '90s',
    },
  })
  assert.deepEqual(built.invocation, [
    '--profile',
    'default',
    '--workspace-id',
    'ws-1',
    'guard',
    'config',
    'set',
    '--runtime-id',
    '6a0bd9d4-ee80-432e-aeb7-368da09c6d2e',
    '--per-task-max-net-tokens',
    '2500000',
    '--enabled=false',
    '--memory-grace',
    '90s',
    '-o',
    'json',
  ])

  const resetBuilt = buildGuardUpdateInvocation({
    profile: 'default',
    workspaceId: 'ws-1',
    agentId: 'ag-1',
    reset: true,
  })
  assert.deepEqual(resetBuilt.args, [
    '--workspace-id',
    'ws-1',
    'guard',
    'config',
    'reset',
    '--agent-id',
    'ag-1',
    '-o',
    'json',
  ])

  assert.throws(
    () => buildGuardUpdateInvocation({ profile: 'default', workspaceId: 'ws-1', patch: {} }),
    (err) => err.code === 'noGuardChanges',
  )
  assert.throws(
    () => buildGuardUpdateInvocation({ profile: 'default', workspaceId: '../bad', patch: { perTaskMaxTurns: 10 } }),
    (err) => err.code === 'invalidGuardTarget',
  )
  assert.throws(
    () => buildGuardUpdateInvocation({ profile: 'default', workspaceId: 'ws-1', patch: { unknownKey: 1 } }),
    (err) => err.code === 'unknownGuardField',
  )
  assert.throws(
    () => buildGuardUpdateInvocation({ profile: 'default', workspaceId: 'ws-1', patch: { tokenAlarmRatio: 0.99 } }),
    (err) => err.code === 'invalidGuardValue',
  )
  assert.throws(
    () => buildGuardUpdateInvocation({ profile: 'default', workspaceId: 'ws-1', patch: { idleTimeout: 'bad' } }),
    (err) => err.code === 'invalidGuardValue',
  )
  assert.throws(
    () => buildGuardUpdateInvocation({ profile: 'default', workspaceId: 'ws-1', patch: { perTaskMaxNetTokens: '' } }),
    (err) => err.code === 'invalidGuardValue',
  )
  assert.throws(
    () => buildGuardUpdateInvocation({ profile: 'default', workspaceId: 'ws-1', patch: { perTaskMaxNetTokens: '   ' } }),
    (err) => err.code === 'invalidGuardValue',
  )
  assert.throws(
    () => buildGuardUpdateInvocation({
      profile: 'default',
      workspaceId: 'ws-1',
      runtimeId: 'rt-1',
      agentId: 'ag-1',
      patch: { perTaskMaxTurns: 10 },
    }),
    (err) => err.code === 'mutuallyExclusiveGuardTarget',
  )
})

test('fetchGuardTargets, fetchGuardConfig, and updateGuardConfig coordinate CLI read-modify-readback', async () => {
  const seen = []
  let netLimit = 2000000
  const run = async (args) => {
    seen.push(args)
    const cmd = args.join(' ')
    if (cmd.includes('runtime list')) {
      return {
        ok: true,
        stdout: JSON.stringify([
          { id: 'rt-1', name: 'claude', deviceName: 'box-1', provider: 'claude', statusName: 'online' },
          { id: 'rt-offline', name: 'codex', deviceName: 'box-2', provider: 'codex', statusName: 'offline' },
        ]),
      }
    }
    if (cmd.includes('agent list')) {
      return {
        ok: true,
        stdout: JSON.stringify([{ id: 'ag-1', name: 'HelperBot', runtimeId: 'rt-1' }]),
      }
    }
    if (cmd.includes('guard config set')) {
      netLimit = 2500000
      return { ok: true, stdout: '{}' }
    }
    if (cmd.includes('guard config get')) {
      return {
        ok: true,
        stdout: JSON.stringify({
          enabled: true,
          perTaskMaxNetTokens: netLimit,
          grace: 60_000_000_000,
          sources: { net_tokens: { tier: 'tier3_runtime', source: 'Runtime Override' } },
        }),
      }
    }
    return { ok: false, stderr: 'unknown' }
  }

  const targets = await fetchGuardTargets({ run, profile: 'default', workspaceId: 'ws-1' })
  assert.equal(targets.runtimes.length, 1)
  assert.equal(targets.runtimes[0].id, 'rt-1')
  assert.equal(targets.agents[0].name, 'HelperBot')

  const initial = await fetchGuardConfig({ run, profile: 'default', workspaceId: 'ws-1', runtimeId: 'rt-1' })
  assert.equal(initial.ok, true)
  assert.equal(initial.values.perTaskMaxNetTokens, 2000000)

  const updated = await updateGuardConfig({
    run,
    profile: 'default',
    workspaceId: 'ws-1',
    runtimeId: 'rt-1',
    patch: { perTaskMaxNetTokens: 2500000 },
  })
  assert.equal(updated.ok, true)
  assert.equal(updated.values.perTaskMaxNetTokens, 2500000)
  assert.ok(seen.some((args) => args.includes('set') && args.includes('2500000')))

  await assert.rejects(
    () => fetchGuardConfig({ run, profile: 'default', workspaceId: 'ws-1', runtimeId: 'rt-1', agentId: 'ag-1' }),
    (err) => err.code === 'mutuallyExclusiveGuardTarget',
  )
  await assert.rejects(
    () => updateGuardConfig({ run, profile: 'default', workspaceId: 'ws-1', runtimeId: 'rt-1', agentId: 'ag-1', reset: true }),
    (err) => err.code === 'mutuallyExclusiveGuardTarget',
  )
})

test('handleGuardTargets and handleGuardConfig enforce HTTP methods, content-type, and validation', async () => {
  const mockRes = () => {
    const out = { status: null, body: null }
    return {
      out,
      res: {
        writeHead(status) { out.status = status },
        end(text) { out.body = JSON.parse(text) },
      },
    }
  }

  const badTargetMethod = mockRes()
  await handleGuardTargets({ method: 'POST', url: '/api/dsh-mopheus/guard/targets' }, badTargetMethod.res, { run: async () => ({}) })
  assert.equal(badTargetMethod.out.status, 405)

  const missingWs = mockRes()
  await handleGuardTargets({ method: 'GET', url: '/api/dsh-mopheus/guard/targets?profile=default' }, missingWs.res, { run: async () => ({}) })
  assert.equal(missingWs.out.status, 400)
  assert.equal(missingWs.out.body.code, 'invalidGuardTarget')

  const badPostType = mockRes()
  await handleGuardConfig({
    method: 'POST',
    url: '/api/dsh-mopheus/guard/config',
    headers: { 'content-type': 'text/plain' },
  }, badPostType.res, { run: async () => ({}) })
  assert.equal(badPostType.out.status, 415)

  const emptyPatchReq = Readable.from([Buffer.from(JSON.stringify({ profile: 'default', workspaceId: 'ws-1', patch: {} }))])
  emptyPatchReq.method = 'POST'
  emptyPatchReq.url = '/api/dsh-mopheus/guard/config'
  emptyPatchReq.headers = { 'content-type': 'application/json' }
  const emptyPatchRes = mockRes()
  await handleGuardConfig(emptyPatchReq, emptyPatchRes.res, { run: async () => ({}) })
  assert.equal(emptyPatchRes.out.status, 400)
  assert.equal(emptyPatchRes.out.body.code, 'noGuardChanges')

  const conflictGetRes = mockRes()
  await handleGuardConfig({
    method: 'GET',
    url: '/api/dsh-mopheus/guard/config?profile=default&workspaceId=ws-1&runtimeId=rt-1&agentId=ag-1',
  }, conflictGetRes.res, { run: async () => ({}) })
  assert.equal(conflictGetRes.out.status, 400)
  assert.equal(conflictGetRes.out.body.code, 'mutuallyExclusiveGuardTarget')

  const unexpectedErrRes = mockRes()
  await handleGuardConfig({
    method: 'GET',
    url: '/api/dsh-mopheus/guard/config?profile=default&workspaceId=ws-1',
  }, unexpectedErrRes.res, {
    run: async () => { throw new Error('boom') },
  })
  assert.equal(unexpectedErrRes.out.status, 500)
  assert.equal(unexpectedErrRes.out.body.code, 'guardReadFailed')
})
