/**
 * Mopheus 智能体与运行时守卫（`guard config`）的 Host 读取与校验层。
 *
 * 所有写操作均基于显式字段白名单生成参数数组交给 `runMorpheus`（不经过 shell），
 * 并只传递用户实际调整的字段，避免覆盖上层内置默认继承链。
 */
import { buildInvocation, RequestError, validateProfile } from './morpheus.js'
import { parseJsonList, parseJsonObject } from './overview.js'

const TARGET_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/
const DURATION_PATTERN = /^(?:\d+(?:\.\d+)?(?:h|m|s|ms))+$/

/**
 * `guard config get` JSON 字段到 `guard config set` CLI 参数的映射表。
 * type:
 * - bool: 布尔值（输出 `--flag=true|false`）
 * - int: 非负整数
 * - uint: 非负整数（字节/速率）
 * - float: 非负浮点数
 * - ratio: [0.50, 0.95] 水位比例
 * - duration: Go duration 字符串（JSON 原始值为纳秒，读写时统一格式化）
 */
export const GUARD_FIELD_SPECS = Object.freeze({
  enabled: { flag: '--enabled', type: 'bool' },
  perTaskMaxNetTokens: { flag: '--per-task-max-net-tokens', type: 'int' },
  perTaskMaxTotalTokens: { flag: '--per-task-max-total-tokens', type: 'int' },
  perTaskMaxTurns: { flag: '--per-task-max-turns', type: 'int' },
  tokenAlarmRatio: { flag: '--token-alarm-ratio', type: 'ratio' },
  burnRateWindow: { flag: '--burn-rate-window', type: 'duration' },
  burnRateMaxTokens: { flag: '--burn-rate-max-tokens', type: 'int' },
  idleTimeout: { flag: '--idle-timeout', type: 'duration' },
  perTaskRssBytes: { flag: '--per-task-rss-bytes', type: 'uint' },
  runtimeTotalRssBytes: { flag: '--runtime-total-rss-bytes', type: 'uint' },
  maxProcesses: { flag: '--max-processes', type: 'int' },
  alarmRatio: { flag: '--alarm-ratio', type: 'ratio' },
  grace: { flag: '--memory-grace', type: 'duration' },
  perTaskMaxCpuPercent: { flag: '--per-task-max-cpu-percent', type: 'float' },
  cpuGrace: { flag: '--cpu-grace', type: 'duration' },
  perTaskMaxDiskWriteBytes: { flag: '--per-task-max-disk-write-bytes', type: 'uint' },
  perTaskMaxDiskWriteRateBps: { flag: '--per-task-max-disk-write-rate-bps', type: 'uint' },
  minHostFreeDiskBytes: { flag: '--min-host-free-disk-bytes', type: 'uint' },
  diskIoGrace: { flag: '--disk-io-grace', type: 'duration' },
  perTaskMaxPsiMemoryAvg10: { flag: '--per-task-max-psi-memory-avg10', type: 'float' },
  perTaskMaxPsiIoAvg10: { flag: '--per-task-max-psi-io-avg10', type: 'float' },
  psiGrace: { flag: '--psi-grace', type: 'duration' },
})

export function validateTargetId(value, { required = false, code = 'invalidGuardTarget' } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new RequestError(code, '缺少目标 ID')
    return ''
  }
  if (typeof value !== 'string' || !TARGET_ID_PATTERN.test(value.trim())) {
    throw new RequestError(code, '目标 ID 格式无效')
  }
  return value.trim()
}

export function nsToDurationStr(nsValue) {
  if (typeof nsValue !== 'number' || !Number.isFinite(nsValue) || nsValue <= 0) return '0s'
  const totalMs = Math.round(nsValue / 1e6)
  if (totalMs <= 0) return '0s'
  if (totalMs % 3_600_000 === 0) return `${totalMs / 3_600_000}h`
  if (totalMs % 60_000 === 0) return `${totalMs / 60_000}m`
  if (totalMs % 1000 === 0) {
    const secs = totalMs / 1000
    if (secs >= 60) {
      const mins = Math.floor(secs / 60)
      const rem = secs % 60
      return rem === 0 ? `${mins}m` : `${mins}m${rem}s`
    }
    return `${secs}s`
  }
  return `${totalMs}ms`
}

export function normalizeGuardConfig(raw) {
  const values = {}
  for (const [key, spec] of Object.entries(GUARD_FIELD_SPECS)) {
    const rawVal = raw?.[key]
    if (spec.type === 'bool') {
      values[key] = rawVal === true
    } else if (spec.type === 'duration') {
      values[key] = typeof rawVal === 'string' && DURATION_PATTERN.test(rawVal)
        ? rawVal
        : nsToDurationStr(rawVal)
    } else {
      values[key] = typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : 0
    }
  }
  const sources = {}
  if (raw?.sources !== null && typeof raw?.sources === 'object' && !Array.isArray(raw.sources)) {
    for (const [key, info] of Object.entries(raw.sources)) {
      if (info === null || typeof info !== 'object') continue
      sources[key] = {
        tier: typeof info.tier === 'string' ? info.tier : '',
        source: typeof info.source === 'string' ? info.source : '',
      }
    }
  }
  return { values, sources }
}

function formatValidatedFieldArg(spec, key, val) {
  if (spec.type === 'bool') {
    if (typeof val !== 'boolean') throw new RequestError('invalidGuardValue', `${key} 必须是布尔值`)
    return `${spec.flag}=${val ? 'true' : 'false'}`
  }
  if (spec.type === 'duration') {
    const text = typeof val === 'string' ? val.trim() : ''
    if (!DURATION_PATTERN.test(text)) {
      throw new RequestError('invalidGuardValue', `${key} 时长格式应如 30s、5m、1h`)
    }
    return text
  }
  if (typeof val !== 'number' && (typeof val !== 'string' || val.trim() === '')) {
    throw new RequestError('invalidGuardValue', `${key} 必须为非负数字`)
  }
  const num = typeof val === 'number' ? val : Number(val.trim())
  if (!Number.isFinite(num) || num < 0) {
    throw new RequestError('invalidGuardValue', `${key} 必须为非负数字`)
  }
  if (spec.type === 'int' || spec.type === 'uint') {
    if (!Number.isInteger(num)) {
      throw new RequestError('invalidGuardValue', `${key} 必须为整数`)
    }
    return String(num)
  }
  if (spec.type === 'ratio' && (num < 0.5 || num > 0.95)) {
    throw new RequestError('invalidGuardValue', `${key} 必须在 0.50 到 0.95 之间`)
  }
  return String(num)
}

function resolveValidatedScope({ profile, workspaceId, runtimeId = '', agentId = '' }) {
  const cleanProfile = validateProfile(profile)
  const cleanWs = validateTargetId(workspaceId, { required: true, code: 'invalidGuardTarget' })
  const cleanRuntime = validateTargetId(runtimeId, { required: false, code: 'invalidGuardTarget' })
  const cleanAgent = validateTargetId(agentId, { required: false, code: 'invalidGuardTarget' })
  if (cleanRuntime !== '' && cleanAgent !== '') {
    throw new RequestError('mutuallyExclusiveGuardTarget', 'runtimeId 与 agentId 不能同时指定，请二选一')
  }
  return { cleanProfile, cleanWs, cleanRuntime, cleanAgent }
}

function buildGuardCommandArgs({ workspaceId, runtimeId = '', agentId = '', action, extraArgs = [] }) {
  const args = ['--workspace-id', workspaceId, 'guard', 'config', action]
  if (runtimeId !== '') args.push('--runtime-id', runtimeId)
  else if (agentId !== '') args.push('--agent-id', agentId)
  if (extraArgs.length > 0) args.push(...extraArgs)
  args.push('-o', 'json')
  return args
}

export function buildGuardUpdateInvocation({ profile, workspaceId, runtimeId = '', agentId = '', patch = {}, reset = false }) {
  const { cleanProfile, cleanWs, cleanRuntime, cleanAgent } = resolveValidatedScope({
    profile,
    workspaceId,
    runtimeId,
    agentId,
  })

  if (reset === true) {
    const args = buildGuardCommandArgs({
      workspaceId: cleanWs,
      runtimeId: cleanRuntime,
      agentId: cleanAgent,
      action: 'reset',
    })
    return { profile: cleanProfile, args, invocation: buildInvocation(cleanProfile, args) }
  }

  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new RequestError('invalidBody', 'patch 必须是 JSON 对象')
  }

  const flagArgs = []
  for (const [key, value] of Object.entries(patch)) {
    const spec = GUARD_FIELD_SPECS[key]
    if (!spec) throw new RequestError('unknownGuardField', `不支持的配置项：${key}`)
    const formatted = formatValidatedFieldArg(spec, key, value)
    if (spec.type === 'bool') flagArgs.push(formatted)
    else flagArgs.push(spec.flag, formatted)
  }

  if (flagArgs.length === 0) {
    throw new RequestError('noGuardChanges', '请至少修改一项配置再保存')
  }

  const args = buildGuardCommandArgs({
    workspaceId: cleanWs,
    runtimeId: cleanRuntime,
    agentId: cleanAgent,
    action: 'set',
    extraArgs: flagArgs,
  })

  return { profile: cleanProfile, args, invocation: buildInvocation(cleanProfile, args) }
}

export async function fetchGuardTargets({ run, profile, workspaceId }) {
  const cleanProfile = validateProfile(profile)
  const cleanWs = validateTargetId(workspaceId, { required: true, code: 'invalidGuardTarget' })

  const [rtRes, agRes] = await Promise.all([
    run(buildInvocation(cleanProfile, ['--workspace-id', cleanWs, 'runtime', 'list', '-o', 'json'])),
    run(buildInvocation(cleanProfile, ['--workspace-id', cleanWs, 'agent', 'list', '-o', 'json'])),
  ])

  const warnings = []
  let runtimes = []
  if (rtRes?.ok === true) {
    try {
      runtimes = parseJsonList(rtRes.stdout)
        .filter((r) => (
          typeof r?.id === 'string'
          && r.id !== ''
          && String(r?.statusName ?? '').toLowerCase() !== 'offline'
        ))
        .map((r) => ({
          id: r.id,
          name: typeof r.name === 'string' && r.name !== '' ? r.name : r.id,
          deviceName: typeof r.deviceName === 'string' ? r.deviceName : '',
          provider: typeof r.provider === 'string' ? r.provider : '',
          statusName: typeof r.statusName === 'string' ? r.statusName : '',
          enabled: r.enabled !== false,
        }))
    } catch {
      warnings.push('runtime')
    }
  } else {
    warnings.push('runtime')
  }

  let agents = []
  if (agRes?.ok === true) {
    try {
      agents = parseJsonList(agRes.stdout)
        .filter((a) => typeof a?.id === 'string' && a.id !== '')
        .map((a) => ({
          id: a.id,
          name: typeof a.name === 'string' && a.name !== '' ? a.name : a.id,
          runtimeId: typeof a.runtimeId === 'string' ? a.runtimeId : '',
          maxConcurrentAgentTasks: typeof a.maxConcurrentAgentTasks === 'number' ? a.maxConcurrentAgentTasks : null,
          timeoutSeconds: typeof a.timeoutSeconds === 'number' ? a.timeoutSeconds : null,
        }))
    } catch {
      warnings.push('agent')
    }
  } else {
    warnings.push('agent')
  }

  return {
    ok: true,
    profile: cleanProfile,
    workspaceId: cleanWs,
    runtimes,
    agents,
    partial: warnings.length > 0,
  }
}

export async function fetchGuardConfig({ run, profile, workspaceId, runtimeId = '', agentId = '' }) {
  const { cleanProfile, cleanWs, cleanRuntime, cleanAgent } = resolveValidatedScope({
    profile,
    workspaceId,
    runtimeId,
    agentId,
  })

  const args = buildGuardCommandArgs({
    workspaceId: cleanWs,
    runtimeId: cleanRuntime,
    agentId: cleanAgent,
    action: 'get',
  })

  const res = await run(buildInvocation(cleanProfile, args))
  if (res?.ok !== true) {
    return {
      ok: false,
      code: res?.code ?? 'guardReadFailed',
      error: res?.error || res?.stderr || '读取守卫配置失败',
      stdout: res?.stdout ?? '',
      stderr: res?.stderr ?? '',
      args,
    }
  }

  let raw
  try {
    raw = parseJsonObject(res.stdout)
  } catch {
    return {
      ok: false,
      code: 'badGuardConfig',
      error: 'guard config get 返回了非 JSON 输出',
      stdout: res?.stdout ?? '',
      stderr: res?.stderr ?? '',
      args,
    }
  }

  return {
    ok: true,
    profile: cleanProfile,
    workspaceId: cleanWs,
    runtimeId: cleanRuntime,
    agentId: cleanAgent,
    args,
    ...normalizeGuardConfig(raw),
  }
}

export async function updateGuardConfig({ run, profile, workspaceId, runtimeId = '', agentId = '', patch = {}, reset = false }) {
  const built = buildGuardUpdateInvocation({ profile, workspaceId, runtimeId, agentId, patch, reset })
  const res = await run(built.invocation)
  if (res?.ok !== true) {
    return {
      ok: false,
      code: res?.code ?? 'guardWriteFailed',
      error: res?.error || res?.stderr || '更新守卫配置失败',
      stdout: res?.stdout ?? '',
      stderr: res?.stderr ?? '',
      args: built.args,
      profile: built.profile,
    }
  }

  // 修改/重置后回读一次最新生效值，确保前端立即展示真实继承与生效来源。
  const refreshed = await fetchGuardConfig({
    run,
    profile: built.profile,
    workspaceId,
    runtimeId,
    agentId,
  })
  return {
    ok: true,
    profile: built.profile,
    args: built.args,
    stdout: res.stdout ?? '',
    ...(refreshed.ok === true ? { values: refreshed.values, sources: refreshed.sources } : {}),
  }
}
