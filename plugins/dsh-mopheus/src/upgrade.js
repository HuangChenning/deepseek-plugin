/**
 * mopheus CLI 的版本升级检测与执行。
 *
 * CLI 的 `upgrade` 子命令只负责下载安装，没有只读的检查开关，所以检测走它自己
 * 的发布清单：`--manifest-url` 是**基础地址**，CLI 会追加 `/mopheus/version.json`。
 * 这里用同一个地址、同一份清单做比较，因此「检测到的新版本」和「升级会装到的
 * 版本」不会不一致。
 *
 * 升级本身仍然是一个显式动作：只有用户点了面板里的按钮才会执行。
 */
import { spawn } from 'node:child_process'

import { parseVersion, runMorpheus } from './morpheus.js'

/** 与 `mopheus upgrade --manifest-url` 同义的默认基础地址。 */
export const DEFAULT_MANIFEST_URL = 'https://mopheus.obs.cn-north-4.myhuaweicloud.com/tools'
export const DEFAULT_CHECK_TTL_MS = 10 * 60 * 1000
export const DEFAULT_UPGRADE_TIMEOUT_MS = 300_000
const MANIFEST_TIMEOUT_MS = 10_000
const MAX_MANIFEST_BYTES = 512 * 1024
const MAX_UPGRADE_OUTPUT_BYTES = 1024 * 1024
/** 超时后 SIGTERM 到 SIGKILL 的宽限时间。 */
const KILL_GRACE_MS = 2_000

const SEMVER = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/

/** 解析成 { parts: [major, minor, patch], prerelease: string[] }；无法解析返回 null。 */
export function parseSemver(value) {
  if (typeof value !== 'string') return null
  const matched = SEMVER.exec(value.trim())
  if (matched === null) return null
  const [, major, minor, patch, prerelease] = matched
  return {
    parts: [Number(major), Number(minor ?? 0), Number(patch ?? 0)],
    prerelease: prerelease === undefined ? [] : prerelease.split('.'),
  }
}

function comparePrerelease(left, right) {
  // 没有预发布标识的正式版高于任何预发布版。
  if (left.length === 0 && right.length === 0) return 0
  if (left.length === 0) return 1
  if (right.length === 0) return -1
  const length = Math.max(left.length, right.length)
  for (let index = 0; index < length; index += 1) {
    const a = left[index]
    const b = right[index]
    // 字段数不同且公共部分相等时，字段更多的一方更高。
    if (a === undefined) return -1
    if (b === undefined) return 1
    const aNumeric = /^\d+$/.test(a)
    const bNumeric = /^\d+$/.test(b)
    if (aNumeric && bNumeric) {
      const diff = Number(a) - Number(b)
      if (diff !== 0) return diff > 0 ? 1 : -1
      continue
    }
    // 数字标识总是低于字母数字标识。
    if (aNumeric !== bNumeric) return aNumeric ? -1 : 1
    if (a !== b) return a > b ? 1 : -1
  }
  return 0
}

/** 语义化版本比较：left > right 返回 1，相等 0，更低 -1；任一无法解析返回 null。 */
export function compareVersions(left, right) {
  const a = parseSemver(left)
  const b = parseSemver(right)
  if (a === null || b === null) return null
  for (let index = 0; index < 3; index += 1) {
    if (a.parts[index] !== b.parts[index]) return a.parts[index] > b.parts[index] ? 1 : -1
  }
  return comparePrerelease(a.prerelease, b.prerelease)
}

/** 基础地址 → CLI 实际读取的清单地址。 */
export function manifestUrlFor(base) {
  return `${String(base).replace(/\/+$/, '')}/mopheus/version.json`
}

/** 从发布清单里取最新版本；结构不符返回 null。 */
export function readManifestVersion(manifest) {
  if (manifest === null || typeof manifest !== 'object') return null
  if (typeof manifest.version !== 'string' || manifest.version.trim() === '') return null
  const releasedAt = typeof manifest.build_time === 'string' ? manifest.build_time : null
  return { version: manifest.version.trim(), releasedAt }
}

/** 拉取发布清单。失败时抛错，由调用方折算成结构化结果。 */
export async function fetchManifest(url, { timeoutMs = MANIFEST_TIMEOUT_MS, fetchImpl = fetch } = {}) {
  const response = await fetchImpl(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (response.ok !== true) throw new Error(`HTTP ${response.status}`)
  const text = await response.text()
  if (text.length > MAX_MANIFEST_BYTES) throw new Error('manifest 过大')
  return JSON.parse(text)
}

/**
 * 一次完整的升级检测。`installed` 为空时自己跑一次 `mopheus version`。
 * 清单结果按 `ttlMs` 缓存，`force` 跳过缓存。
 */
export function createUpgradeChecker({ binary, manifestUrl = DEFAULT_MANIFEST_URL, ttlMs = DEFAULT_CHECK_TTL_MS, timeoutMs, fetchImpl }) {
  let cached = null

  return async function checkUpgrade({ force = false, now = Date.now() } = {}) {
    const installed = parseVersion(
      (await runMorpheus(binary, ['version'], { timeoutMs })).stdout ?? '',
    )

    if (force !== true && cached !== null && now - cached.at < ttlMs) {
      return { ...cached.payload, installed, cached: true }
    }

    let manifest
    try {
      manifest = await fetchManifest(manifestUrlFor(manifestUrl), { timeoutMs, fetchImpl })
    } catch (error) {
      return {
        ok: false,
        code: 'manifestUnreachable',
        error: `无法读取发布清单：${String(error?.message ?? error)}`,
        installed,
        manifestUrl,
      }
    }

    const latest = readManifestVersion(manifest)
    if (latest === null) {
      return {
        ok: false,
        code: 'badManifest',
        error: '发布清单里没有 version 字段',
        installed,
        manifestUrl,
      }
    }

    const comparison = compareVersions(latest.version, installed)
    const payload = {
      ok: true,
      installed,
      latest: latest.version,
      releasedAt: latest.releasedAt,
      // 版本无法解析时不谎报「已是最新」，交给界面显示无法比较。
      updateAvailable: comparison === null ? null : comparison > 0,
      manifestUrl,
    }
    cached = { at: now, payload }
    return { ...payload, cached: false }
  }
}

/**
 * 执行 `mopheus upgrade`。
 *
 * 用 spawn 且把 stdin 关掉：升级过程若意外要求交互输入，进程会立刻拿到 EOF 而
 * 不是把这次请求挂到超时。输出有上限；超时后终止整个进程组并立刻返回，避免
 * 下载子进程留在后台继续替换二进制。
 */
export function runUpgrade({ binary, manifestUrl, timeoutMs = DEFAULT_UPGRADE_TIMEOUT_MS }) {
  const args = ['upgrade']
  // 只有用户显式覆盖了清单地址才传给 CLI；默认让 CLI 用它自己的内置地址，
  // 这样即使本插件的默认值过期，升级本身仍然可用。
  if (typeof manifestUrl === 'string' && manifestUrl !== '' && manifestUrl !== DEFAULT_MANIFEST_URL) {
    args.push('--manifest-url', manifestUrl)
  }

  return new Promise((resolve) => {
    let child
    try {
      child = spawn(binary, args, {
        stdio: ['ignore', 'pipe', 'pipe'],
        // 单独进程组：超时才能连同 CLI 派生的下载进程一起终止。
        detached: process.platform !== 'win32',
      })
    } catch (error) {
      resolve({ ok: false, code: 'spawnFailed', error: String(error?.message ?? error) })
      return
    }

    const stdout = []
    const stderr = []
    let size = 0
    let truncated = false
    let timedOut = false
    let settled = false
    let killTimer = null

    const collect = (chunk, into) => {
      size += chunk.length
      if (size > MAX_UPGRADE_OUTPUT_BYTES) {
        truncated = true
        return
      }
      into.push(chunk)
    }
    child.stdout?.on('data', (chunk) => collect(chunk, stdout))
    child.stderr?.on('data', (chunk) => collect(chunk, stderr))

    const killGroup = (signal) => {
      try {
        if (process.platform !== 'win32' && typeof child.pid === 'number') {
          process.kill(-child.pid, signal)
        } else {
          child.kill(signal)
        }
      } catch {
        // 进程组已经退出。
      }
    }

    const timer = setTimeout(() => {
      timedOut = true
      killGroup('SIGTERM')
      // 安装脚本可能不理会 SIGTERM；稍后强制结束，且不因为这个定时器拖住进程退出。
      killTimer = setTimeout(() => killGroup('SIGKILL'), KILL_GRACE_MS)
      killTimer.unref?.()
      // 孙进程可能仍握着管道；不等它，否则这次请求会被挂到它自己退出。
      child.stdout?.destroy()
      child.stderr?.destroy()
      finish({ ok: false, code: 'timeout', error: `升级超时（${timeoutMs} ms）` })
    }, timeoutMs)

    function finish(result) {
      if (settled) return
      settled = true
      clearTimeout(timer)
      const text = (chunks) => Buffer.concat(chunks).toString('utf8')
      resolve({
        ...result,
        stdout: text(stdout),
        stderr: text(stderr),
        ...(truncated ? { truncated: true } : {}),
      })
    }

    child.on('error', (error) => {
      finish(
        error?.code === 'ENOENT'
          ? { ok: false, code: 'binaryMissing', error: `找不到 mopheus 可执行文件：${binary}` }
          : { ok: false, code: 'spawnFailed', error: String(error?.message ?? error) },
      )
    })
    child.on('close', (code, signal) => {
      if (timedOut) {
        finish({ ok: false, code: 'timeout', error: `升级超时（${timeoutMs} ms）` })
        return
      }
      if (typeof code === 'number') {
        finish(code === 0 ? { ok: true, exitCode: 0 } : { ok: false, exitCode: code })
        return
      }
      finish({ ok: false, code: 'spawnFailed', error: `升级进程异常结束（${String(signal)}）` })
    })
  })
}
