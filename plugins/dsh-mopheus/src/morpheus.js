/**
 * 本机 `mopheus` CLI 的调用层：解析可执行文件、拆分用户输入的命令、校验
 * profile，并以参数数组执行子进程。
 *
 * 浏览器只能提交一段命令行文本和一个 profile 名；这里把它拆成参数数组后
 * 交给 execFile，绝不经过 shell，因此输入无法变成另一条可执行语句。profile
 * 也不允许写在命令里，切换 profile 只走插件显式传入的 `--profile`。
 */
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

/** 单次命令默认超时；workspace export 之类较慢的命令可在 config 里放宽。 */
export const DEFAULT_TIMEOUT_MS = 60_000
export const MAX_TIMEOUT_MS = 300_000

/** execFile 默认只留 1 MiB，而 workspace/ticket 列表很容易超过它。 */
const MAX_OUTPUT_BYTES = 16 * 1024 * 1024

/** 浏览器提交的命令行文本上限，远小于 CLI 输出上限。 */
const MAX_COMMAND_LENGTH = 8 * 1024
const MAX_ARGS = 64
const MAX_ARG_LENGTH = 4_096

/** profile 名来自 `mopheus profile list`，只接受 CLI 实际会生成的形状。 */
const PROFILE_PATTERN = /^[A-Za-z0-9._-]{1,128}$/

/** 请求体形状或内容不合法：路由层把它映射成 400。`code` 供浏览器半边本地化。 */
export class RequestError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

/** 裁剪可执行文件路径和超时配置，避免补丁里写入异常值。 */
export function normalizeTimeout(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_TIMEOUT_MS
  return Math.min(Math.max(Math.trunc(value), 1_000), MAX_TIMEOUT_MS)
}

/**
 * 选择 mopheus 二进制。桌面版从 Finder 启动时 PATH 往往不含 `~/.local/bin`，
 * 因此优先使用本机常见的绝对路径；config.binary 和 MORPHEUS_BIN 可以覆盖。
 */
export function resolveBinary(configured, env = process.env, exists = existsSync) {
  if (typeof configured === 'string' && configured.trim() !== '') return configured.trim()
  const fromEnv = env.MORPHEUS_BIN
  if (typeof fromEnv === 'string' && fromEnv.trim() !== '') return fromEnv.trim()
  for (const candidate of [
    join(homedir(), '.local', 'bin', 'mopheus'),
    '/usr/local/bin/mopheus',
    '/opt/homebrew/bin/mopheus',
  ]) {
    if (exists(candidate)) return candidate
  }
  return 'mopheus'
}

/**
 * 把一段命令行文本拆成参数数组。
 *
 * 引号规则与 POSIX 一致：单引号内原样保留（包括反斜杠），双引号内反斜杠只转义
 * `"` 和 `\`。引号未闭合时抛错，而不是猜一个用户没写的结果。
 */
export function splitArgs(input) {
  if (typeof input !== 'string') throw new RequestError('invalidCommand', 'command 必须是字符串')
  const text = input.trim()
  if (text === '') throw new RequestError('emptyCommand', '请输入 mopheus 子命令')
  if (text.length > MAX_COMMAND_LENGTH) throw new RequestError('commandTooLong', '命令过长')

  const args = []
  let current = ''
  let started = false
  /** 'none' | 'single' | 'double' */
  let mode = 'none'
  let escaped = false

  for (const char of text) {
    if (mode === 'single') {
      // 单引号内一切原样保留，包括反斜杠。
      if (char === "'") mode = 'none'
      else current += char
      started = true
      continue
    }
    if (escaped) {
      // 双引号内反斜杠只转义 `"` 和 `\`，其余连反斜杠一起保留。
      if (mode === 'double' && char !== '"' && char !== '\\') current += '\\'
      current += char
      escaped = false
      started = true
      continue
    }
    if (char === '\\') {
      escaped = true
      continue
    }
    if (mode === 'double') {
      if (char === '"') mode = 'none'
      else current += char
      started = true
      continue
    }
    if (char === '"' || char === "'") {
      mode = char === '"' ? 'double' : 'single'
      started = true
      continue
    }
    if (/\s/.test(char)) {
      if (started) {
        args.push(current)
        current = ''
        started = false
      }
      continue
    }
    current += char
    started = true
  }

  if (escaped) current += '\\'
  if (mode !== 'none') throw new RequestError('unterminatedQuote', '命令中的引号没有闭合')
  if (started) args.push(current)
  return args
}

/** `mopheus profile list -o json` 的 profile 名。 */
export function validateProfile(profile) {
  if (typeof profile !== 'string' || !PROFILE_PATTERN.test(profile)) {
    throw new RequestError('invalidProfile', 'profile 无效')
  }
  return profile
}

export function validateRunRequest(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new RequestError('invalidBody', '请求体必须是 JSON 对象')
  }
  const profile = validateProfile(body.profile)
  const args = splitArgs(body.command)
  if (args.length === 0) throw new RequestError('emptyCommand', '请输入 mopheus 子命令')
  if (args.length > MAX_ARGS) throw new RequestError('tooManyArgs', '参数过多')
  for (const arg of args) {
    if (arg.length > MAX_ARG_LENGTH) throw new RequestError('argTooLong', '单个参数过长')
    if (arg === '--profile' || arg.startsWith('--profile=')) {
      throw new RequestError('profileInCommand', 'profile 由插件选择，不能写在命令里')
    }
  }
  return { profile, args }
}

/** `--profile` 放在子命令之前，和 CLI 的全局参数位置一致。 */
export function buildInvocation(profile, args) {
  return ['--profile', profile, ...args]
}

/** `mopheus version` 的首行形如 `mopheus version 2.2.17`。 */
export function parseVersion(output) {
  const matched = /^mopheus version (\S+)/m.exec(String(output))
  return matched === null ? null : matched[1]
}

/** 执行一次 CLI，并把退出码/超时/找不到二进制都折算成结构化结果。 */
export async function runMorpheus(binary, args, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  try {
    const { stdout, stderr } = await execFileAsync(binary, args, {
      encoding: 'utf8',
      timeout: timeoutMs,
      maxBuffer: MAX_OUTPUT_BYTES,
    })
    return { ok: true, exitCode: 0, stdout, stderr }
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return { ok: false, code: 'binaryMissing', error: `找不到 mopheus 可执行文件：${binary}` }
    }
    if (error?.killed === true || (error?.signal !== undefined && error?.signal !== null)) {
      return {
        ok: false,
        code: 'timeout',
        error: `命令超时（${timeoutMs} ms）`,
        stdout: error?.stdout ?? '',
        stderr: error?.stderr ?? '',
      }
    }
    if (typeof error?.code === 'number') {
      return { ok: false, exitCode: error.code, stdout: error?.stdout ?? '', stderr: error?.stderr ?? '' }
    }
    return { ok: false, code: 'spawnFailed', error: String(error?.message ?? error) }
  }
}
