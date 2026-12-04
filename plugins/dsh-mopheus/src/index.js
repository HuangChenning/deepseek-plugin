/**
 * Host 半边：给浏览器半边提供三个同源 HTTP 路由。
 *
 * 永久安装的 profile bundle 不经过动态 runner，因此不能用 `host.call`；
 * 同源 HTTP 路由 + `fetch` 是这个场景的规范桥梁（与 dsh-soup、mes-plan-list
 * 的做法一致）。路由只做三件事：读 profile 列表、用所选 profile 执行一条
 * mopheus 子命令、以及检测 CLI 是否有新版本。
 */
import { homedir } from 'node:os'
import { join } from 'node:path'

import {
  buildInvocation,
  MAX_TIMEOUT_MS,
  normalizeTimeout,
  parseVersion,
  RequestError,
  resolveBinary,
  runMorpheus,
  validateProfile,
  validateRunRequest,
} from './morpheus.js'
import {
  fetchGuardConfig,
  fetchGuardTargets,
  updateGuardConfig,
} from './guard.js'
import { createOverviewFetcher, DEFAULT_OVERVIEW_TTL_MS } from './overview.js'
import {
  createUpgradeChecker,
  DEFAULT_CHECK_TTL_MS,
  DEFAULT_MANIFEST_URL,
  DEFAULT_UPGRADE_TIMEOUT_MS,
  runUpgrade,
} from './upgrade.js'

const DEFAULT_TASK_CACHE_DIR = join(homedir(), '.dsh', 'storages', 'dsh-mopheus')

const STATE_PATH = '/api/dsh-mopheus/state'
const RUN_PATH = '/api/dsh-mopheus/run'
const OVERVIEW_PATH = '/api/dsh-mopheus/overview'
const GUARD_TARGETS_PATH = '/api/dsh-mopheus/guard/targets'
const GUARD_CONFIG_PATH = '/api/dsh-mopheus/guard/config'
const UPGRADE_PATH = '/api/dsh-mopheus/upgrade'
const UPGRADE_RUN_PATH = '/api/dsh-mopheus/upgrade/run'
const MAX_BODY_BYTES = 64 * 1024
const JSON_CONTENT_TYPE = /^application\/json(?:\s*;|$)/i

function writeJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  response.end(JSON.stringify(payload))
}

/** 清单缓存时长：0 表示每次都重新拉取，上限 24 小时。 */
function normalizeTtl(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_CHECK_TTL_MS
  return Math.min(Math.max(Math.trunc(value), 0), 24 * 60 * 60 * 1000)
}

/** 升级要下载二进制，默认比普通命令给得多；上限与普通命令一致。 */
function normalizeUpgradeTimeout(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_UPGRADE_TIMEOUT_MS
  return Math.min(Math.max(Math.trunc(value), 1_000), MAX_TIMEOUT_MS)
}

async function readJsonBody(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new RequestError('bodyTooLarge', '请求体过大')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new RequestError('badJson', '请求体必须是有效 JSON')
  }
}

/** `config show` 的 JSON 里带 profile；读不到时退回环境变量。 */
function activeFromConfig(output, fallback) {
  try {
    const value = JSON.parse(output)
    if (typeof value?.profile === 'string' && value.profile !== '') return value.profile
  } catch {
    // 输出不是 JSON 时继续用环境变量。
  }
  return fallback
}

async function handleState(request, response, options) {
  if (request.method !== 'GET') {
    writeJson(response, 405, { ok: false, code: 'methodNotAllowed', error: '只支持 GET' })
    return
  }

  const [profilesResult, configResult, versionResult] = await Promise.all([
    runMorpheus(options.binary, ['profile', 'list', '-o', 'json'], options),
    runMorpheus(options.binary, ['config', 'show', '-o', 'json'], options),
    runMorpheus(options.binary, ['version'], options),
  ])

  if (profilesResult.ok !== true) {
    writeJson(response, 200, {
      ok: false,
      binary: options.binary,
      code: profilesResult.code ?? 'stateFailed',
      error: profilesResult.error ?? 'mopheus profile list 执行失败',
    })
    return
  }

  let profiles
  try {
    profiles = JSON.parse(profilesResult.stdout)
  } catch {
    writeJson(response, 200, {
      ok: false,
      binary: options.binary,
      code: 'badProfileList',
      error: 'mopheus profile list 返回了非 JSON 输出',
    })
    return
  }
  if (!Array.isArray(profiles)) {
    writeJson(response, 200, {
      ok: false,
      binary: options.binary,
      code: 'badProfileList',
      error: 'profile 列表格式无效',
    })
    return
  }

  const envProfile = typeof process.env.MOPHEUS_PROFILE === 'string' && process.env.MOPHEUS_PROFILE !== ''
    ? process.env.MOPHEUS_PROFILE
    : 'default'
  const active = configResult.ok === true
    ? activeFromConfig(configResult.stdout, envProfile)
    : envProfile
  const version = versionResult.ok === true ? parseVersion(versionResult.stdout) : null

  writeJson(response, 200, {
    ok: true,
    binary: options.binary,
    version,
    active,
    profiles,
  })
}

async function handleRun(request, response, options) {
  if (request.method !== 'POST') {
    writeJson(response, 405, { ok: false, code: 'methodNotAllowed', error: '只支持 POST' })
    return
  }
  if (!JSON_CONTENT_TYPE.test(request.headers['content-type'] ?? '')) {
    writeJson(response, 415, { ok: false, code: 'badContentType', error: 'Content-Type 必须是 application/json' })
    return
  }

  let body
  try {
    body = await readJsonBody(request)
  } catch (error) {
    writeJson(response, 400, { ok: false, code: error.code ?? 'badJson', error: error.message })
    return
  }

  let invocation
  try {
    invocation = validateRunRequest(body)
  } catch (error) {
    writeJson(response, 400, { ok: false, code: error.code ?? 'invalidBody', error: error.message })
    return
  }

  const result = await runMorpheus(options.binary, buildInvocation(invocation.profile, invocation.args), options)
  writeJson(response, 200, {
    ...result,
    profile: invocation.profile,
    args: invocation.args,
  })
}

async function handleUpgrade(request, response, checkUpgrade) {
  if (request.method !== 'GET') {
    writeJson(response, 405, { ok: false, code: 'methodNotAllowed', error: '只支持 GET' })
    return
  }
  // ?refresh=1 跳过清单缓存，用于用户手动点「检查更新」。
  const url = new URL(request.url ?? '/', 'http://localhost')
  const result = await checkUpgrade({ force: url.searchParams.get('refresh') === '1' })
  writeJson(response, 200, result)
}

export async function handleOverview(request, response, getOverview) {
  if (request.method !== 'GET') {
    writeJson(response, 405, { ok: false, code: 'methodNotAllowed', error: '只支持 GET' })
    return
  }
  const url = new URL(request.url ?? '/', 'http://localhost')
  const profileParam = url.searchParams.get('profile') ?? ''
  let profile
  try {
    profile = validateProfile(profileParam)
  } catch (error) {
    writeJson(response, 400, { ok: false, code: error.code ?? 'invalidProfile', error: error.message })
    return
  }
  const result = await getOverview({ profile, force: url.searchParams.get('refresh') === '1' })
  writeJson(response, 200, result)
}

function writeGuardError(response, error, fallback400Code, fallback500Code) {
  const isBadRequest = error instanceof RequestError
  writeJson(response, isBadRequest ? 400 : 500, {
    ok: false,
    code: isBadRequest ? (error.code ?? fallback400Code) : fallback500Code,
    error: error.message,
  })
}

export async function handleGuardTargets(request, response, { run }) {
  if (request.method !== 'GET') {
    writeJson(response, 405, { ok: false, code: 'methodNotAllowed', error: '只支持 GET' })
    return
  }
  const url = new URL(request.url ?? '/', 'http://localhost')
  try {
    const result = await fetchGuardTargets({
      run,
      profile: url.searchParams.get('profile') ?? '',
      workspaceId: url.searchParams.get('workspaceId') ?? '',
    })
    writeJson(response, 200, result)
  } catch (error) {
    writeGuardError(response, error, 'invalidGuardTarget', 'guardReadFailed')
  }
}

export async function handleGuardConfig(request, response, { run }) {
  if (request.method === 'GET') {
    const url = new URL(request.url ?? '/', 'http://localhost')
    try {
      const result = await fetchGuardConfig({
        run,
        profile: url.searchParams.get('profile') ?? '',
        workspaceId: url.searchParams.get('workspaceId') ?? '',
        runtimeId: url.searchParams.get('runtimeId') ?? '',
        agentId: url.searchParams.get('agentId') ?? '',
      })
      writeJson(response, 200, result)
    } catch (error) {
      writeGuardError(response, error, 'invalidGuardTarget', 'guardReadFailed')
    }
    return
  }

  if (request.method !== 'POST') {
    writeJson(response, 405, { ok: false, code: 'methodNotAllowed', error: '只支持 GET 或 POST' })
    return
  }
  if (!JSON_CONTENT_TYPE.test(request.headers['content-type'] ?? '')) {
    writeJson(response, 415, { ok: false, code: 'badContentType', error: 'Content-Type 必须是 application/json' })
    return
  }

  let body
  try {
    body = await readJsonBody(request)
  } catch (error) {
    writeJson(response, 400, { ok: false, code: error.code ?? 'badJson', error: error.message })
    return
  }

  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    writeJson(response, 400, { ok: false, code: 'invalidBody', error: '请求体必须是 JSON 对象' })
    return
  }

  try {
    const result = await updateGuardConfig({
      run,
      profile: body.profile,
      workspaceId: body.workspaceId,
      runtimeId: body.runtimeId ?? '',
      agentId: body.agentId ?? '',
      patch: body.patch ?? {},
      reset: body.reset === true,
    })
    writeJson(response, 200, result)
  } catch (error) {
    writeGuardError(response, error, 'invalidGuardValue', 'guardWriteFailed')
  }
}

/** 同一时刻只允许一个升级：并发替换同一个二进制没有意义，也会互相打断。 */
let upgradeInFlight = false

async function handleUpgradeRun(request, response, { runUpgrade, readInstalled }) {
  if (request.method !== 'POST') {
    writeJson(response, 405, { ok: false, code: 'methodNotAllowed', error: '只支持 POST' })
    return
  }
  // 与 /run 一样要求 JSON：普通跨站表单提交因此到不了这里。
  if (!JSON_CONTENT_TYPE.test(request.headers['content-type'] ?? '')) {
    writeJson(response, 415, { ok: false, code: 'badContentType', error: 'Content-Type 必须是 application/json' })
    return
  }
  if (upgradeInFlight) {
    writeJson(response, 409, { ok: false, code: 'upgradeInProgress', error: '已有升级在进行中' })
    return
  }

  upgradeInFlight = true
  try {
    const result = await runUpgrade()
    // 升级后重新读一次版本：面板据此显示实际装上的版本，而不是相信退出码。
    const installed = result.ok === true ? await readInstalled() : null
    writeJson(response, 200, { ...result, installed })
  } finally {
    upgradeInFlight = false
  }
}

export const inject = ['webServer']

export function apply(ctx, config = {}) {
  const options = {
    binary: resolveBinary(config?.binary),
    timeoutMs: normalizeTimeout(config?.timeoutMs),
  }
  const manifestUrl = typeof config?.manifestUrl === 'string' && config.manifestUrl.trim() !== ''
    ? config.manifestUrl.trim()
    : DEFAULT_MANIFEST_URL
  const getOverview = createOverviewFetcher({
    binary: options.binary,
    timeoutMs: options.timeoutMs,
    ttlMs: normalizeTtl(config?.overviewCacheTtlMs ?? DEFAULT_OVERVIEW_TTL_MS),
    cacheDir: DEFAULT_TASK_CACHE_DIR,
  })
  const checkUpgrade = createUpgradeChecker({
    binary: options.binary,
    timeoutMs: options.timeoutMs,
    manifestUrl,
    ttlMs: normalizeTtl(config?.upgradeCheckTtlMs),
  })
  const upgradeRunner = {
    runUpgrade: () => runUpgrade({
      binary: options.binary,
      manifestUrl,
      timeoutMs: normalizeUpgradeTimeout(config?.upgradeTimeoutMs),
    }),
    readInstalled: async () => parseVersion(
      (await runMorpheus(options.binary, ['version'], options)).stdout ?? '',
    ),
  }

  const runCli = (args) => runMorpheus(options.binary, args, options)

  ctx.effect(() => {
    const disposeState = ctx.webServer.register({
      kind: 'exact',
      path: STATE_PATH,
      handler: (request, response) => handleState(request, response, options),
    })
    const disposeRun = ctx.webServer.register({
      kind: 'exact',
      path: RUN_PATH,
      handler: (request, response) => handleRun(request, response, options),
    })
    const disposeOverview = ctx.webServer.register({
      kind: 'exact',
      path: OVERVIEW_PATH,
      handler: (request, response) => handleOverview(request, response, getOverview),
    })
    const disposeGuardTargets = ctx.webServer.register({
      kind: 'exact',
      path: GUARD_TARGETS_PATH,
      handler: (request, response) => handleGuardTargets(request, response, { run: runCli }),
    })
    const disposeGuardConfig = ctx.webServer.register({
      kind: 'exact',
      path: GUARD_CONFIG_PATH,
      handler: (request, response) => handleGuardConfig(request, response, { run: runCli }),
    })
    const disposeUpgrade = ctx.webServer.register({
      kind: 'exact',
      path: UPGRADE_PATH,
      handler: (request, response) => handleUpgrade(request, response, checkUpgrade),
    })
    const disposeUpgradeRun = ctx.webServer.register({
      kind: 'exact',
      path: UPGRADE_RUN_PATH,
      handler: (request, response) => handleUpgradeRun(request, response, upgradeRunner),
    })
    return () => {
      getOverview.dispose?.()
      disposeState()
      disposeRun()
      disposeOverview()
      disposeGuardTargets()
      disposeGuardConfig()
      disposeUpgrade()
      disposeUpgradeRun()
    }
  }, 'dsh-mopheus: routes')
}
