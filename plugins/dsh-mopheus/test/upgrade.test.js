import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import {
  compareVersions,
  createUpgradeChecker,
  fetchManifest,
  manifestUrlFor,
  parseSemver,
  readManifestVersion,
  runUpgrade,
} from '../src/upgrade.js'

test('parseSemver accepts v-prefixed, partial, and prerelease versions', () => {
  assert.deepEqual(parseSemver('2.2.17'), { parts: [2, 2, 17], prerelease: [] })
  assert.deepEqual(parseSemver('v2.2.18'), { parts: [2, 2, 18], prerelease: [] })
  assert.deepEqual(parseSemver('v1.1.0-beta.20260618'), {
    parts: [1, 1, 0],
    prerelease: ['beta', '20260618'],
  })
  assert.deepEqual(parseSemver('3'), { parts: [3, 0, 0], prerelease: [] })
  assert.deepEqual(parseSemver('2.2.17+build.5'), { parts: [2, 2, 17], prerelease: [] })
})

test('parseSemver rejects values it cannot compare', () => {
  for (const value of ['', 'latest', 'v', '2.2.x', null, undefined, 42]) {
    assert.equal(parseSemver(value), null)
  }
})

test('compareVersions orders releases and prereleases', () => {
  assert.equal(compareVersions('v2.2.18', '2.2.17'), 1)
  assert.equal(compareVersions('2.2.17', 'v2.2.18'), -1)
  assert.equal(compareVersions('2.2.17', 'v2.2.17'), 0)
  assert.equal(compareVersions('3.0.0', '2.99.99'), 1)
  assert.equal(compareVersions('2.3.0', '2.2.99'), 1)
  // 正式版高于同版本号的预发布版。
  assert.equal(compareVersions('2.2.18', '2.2.18-beta.1'), 1)
  assert.equal(compareVersions('2.2.18-beta.1', '2.2.18'), -1)
  assert.equal(compareVersions('2.2.18-beta.2', '2.2.18-beta.1'), 1)
  assert.equal(compareVersions('2.2.18-beta.10', '2.2.18-beta.9'), 1)
  assert.equal(compareVersions('2.2.18-1', '2.2.18-alpha'), -1)
  assert.equal(compareVersions('2.2.18-beta', '2.2.18-beta.1'), -1)
})

test('compareVersions returns null when either side is unparseable', () => {
  assert.equal(compareVersions('latest', '2.2.17'), null)
  assert.equal(compareVersions('v2.2.18', null), null)
})

test('manifestUrlFor appends the path the CLI itself requests', () => {
  assert.equal(
    manifestUrlFor('https://example.com/tools'),
    'https://example.com/tools/mopheus/version.json',
  )
  // 尾部斜杠不应产生双斜杠。
  assert.equal(
    manifestUrlFor('https://example.com/tools/'),
    'https://example.com/tools/mopheus/version.json',
  )
})

test('readManifestVersion reads the CLI release manifest shape', () => {
  const manifest = {
    version: 'v2.2.18',
    tag: 'v2.2.18',
    build_time: '2026-11-28T04:35:50+08:00',
    downloads: { darwin_arm64: 'x' },
  }
  assert.deepEqual(readManifestVersion(manifest), {
    version: 'v2.2.18',
    releasedAt: '2026-11-28T04:35:50+08:00',
  })
})

test('readManifestVersion rejects shapes without a usable version', () => {
  for (const manifest of [null, {}, { version: '' }, { version: '   ' }, { version: 2 }]) {
    assert.equal(readManifestVersion(manifest), null)
  }
})

/** 起一个只服务一次清单的本地 HTTP 服务，测试结束后关闭。 */
async function withManifestServer(body, run) {
  const server = createServer((request, response) => {
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(typeof body === 'string' ? body : JSON.stringify(body))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  try {
    await run(`http://127.0.0.1:${port}/version.json`)
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
}

test('fetchManifest reads a real HTTP response', async () => {
  await withManifestServer({ version: 'v9.9.9', build_time: '2026-01-01T00:00:00+08:00' }, async (url) => {
    const manifest = await fetchManifest(url)
    assert.equal(manifest.version, 'v9.9.9')
  })
})

test('fetchManifest surfaces a non-2xx status', async () => {
  const server = createServer((request, response) => {
    response.writeHead(403)
    response.end('denied')
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  try {
    await assert.rejects(() => fetchManifest(`http://127.0.0.1:${port}/version.json`), /HTTP 403/)
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
})

/** 用 node 可执行文件冒充 mopheus，让 checker 不依赖本机安装的 CLI。 */
const FAKE_CLI = process.execPath

test('checkUpgrade reports an available update', async () => {
  await withManifestServer({ version: 'v9.9.9', build_time: '2026-11-28T04:35:50+08:00' }, async (url) => {
    const check = createUpgradeChecker({ binary: FAKE_CLI, manifestUrl: url, timeoutMs: 5_000 })
    // node -e 的输出不是 `mopheus version …`，因此 installed 为 null。
    const result = await check({ force: true })
    assert.equal(result.ok, true)
    assert.equal(result.latest, 'v9.9.9')
    assert.equal(result.releasedAt, '2026-11-28T04:35:50+08:00')
    // 读不到本机版本时不能谎报「已是最新」。
    assert.equal(result.updateAvailable, null)
    assert.equal(result.installed, null)
  })
})

test('checkUpgrade requests the same manifest path the CLI uses', async () => {
  let requested = ''
  const server = createServer((request, response) => {
    requested = request.url
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ version: 'v9.9.9' }))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  try {
    const check = createUpgradeChecker({ binary: FAKE_CLI, manifestUrl: `http://127.0.0.1:${port}/tools`, timeoutMs: 5_000 })
    await check({ force: true })
    assert.equal(requested, '/tools/mopheus/version.json')
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
})

test('checkUpgrade caches the manifest until forced', async () => {
  let hits = 0
  const server = createServer((request, response) => {
    hits += 1
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ version: 'v9.9.9' }))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const url = `http://127.0.0.1:${port}/version.json`
  try {
    const check = createUpgradeChecker({ binary: FAKE_CLI, manifestUrl: url, ttlMs: 60_000, timeoutMs: 5_000 })
    const first = await check({ now: 0 })
    const second = await check({ now: 1_000 })
    assert.equal(first.cached, false)
    assert.equal(second.cached, true)
    assert.equal(hits, 1)
    const forced = await check({ force: true, now: 1_000 })
    assert.equal(forced.cached, false)
    assert.equal(hits, 2)
    // 缓存过期后重新拉取。
    await check({ now: 100_000 })
    assert.equal(hits, 3)
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
})

test('checkUpgrade reports an unreachable manifest without throwing', async () => {
  const check = createUpgradeChecker({
    binary: FAKE_CLI,
    manifestUrl: 'http://127.0.0.1:1/tools',
    timeoutMs: 5_000,
  })
  const result = await check({ force: true })
  assert.equal(result.ok, false)
  assert.equal(result.code, 'manifestUnreachable')
  assert.match(result.error, /无法读取发布清单/)
})

test('checkUpgrade reports a manifest without a version', async () => {
  await withManifestServer({ tag: 'v1', downloads: {} }, async (url) => {
    const check = createUpgradeChecker({ binary: FAKE_CLI, manifestUrl: url, timeoutMs: 5_000 })
    const result = await check({ force: true })
    assert.equal(result.ok, false)
    assert.equal(result.code, 'badManifest')
  })
})

/** 在独立临时目录里写一个可执行的假 mopheus，用完即删。 */
async function withFakeCli(script, run) {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-mopheus-test-'))
  const file = join(dir, 'mopheus')
  await writeFile(file, `#!/bin/sh\n${script}\n`, { mode: 0o755 })
  try {
    await run(file)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

test('runUpgrade reports success with the CLI output', async () => {
  await withFakeCli('echo "Upgrading to v9.9.9"; echo "done" >&2; exit 0', async (binary) => {
    const result = await runUpgrade({ binary, timeoutMs: 10_000 })
    assert.equal(result.ok, true)
    assert.equal(result.exitCode, 0)
    assert.match(result.stdout, /Upgrading to v9\.9\.9/)
    assert.match(result.stderr, /done/)
  })
})

test('runUpgrade reports a non-zero exit code', async () => {
  await withFakeCli('echo "boom" >&2; exit 3', async (binary) => {
    const result = await runUpgrade({ binary, timeoutMs: 10_000 })
    assert.equal(result.ok, false)
    assert.equal(result.exitCode, 3)
    assert.match(result.stderr, /boom/)
  })
})

test('runUpgrade times out instead of hanging', async () => {
  await withFakeCli('sleep 30', async (binary) => {
    const started = Date.now()
    const result = await runUpgrade({ binary, timeoutMs: 500 })
    assert.equal(result.ok, false)
    assert.equal(result.code, 'timeout')
    // 必须在超时后立刻返回，而不是等被杀掉的子进程自己结束。
    assert.ok(Date.now() - started < 5_000, `超时返回用了 ${Date.now() - started} ms`)
  })
})

test('runUpgrade kills the whole process group on timeout', async () => {
  // 安装脚本派生的下载进程若留在后台，可能在面板返回失败之后继续替换二进制。
  await withFakeCli('sleep 30 & echo "pid:$!"; wait', async (binary) => {
    const result = await runUpgrade({ binary, timeoutMs: 500 })
    assert.equal(result.code, 'timeout')
    const pid = Number(/pid:(\d+)/.exec(result.stdout)?.[1])
    assert.ok(Number.isInteger(pid), `未从输出里读到孙进程 pid：${JSON.stringify(result.stdout)}`)
    await waitForExit(pid)
  })
})

/** 轮询到进程消失为止；超时则判定它还活着。 */
async function waitForExit(pid, timeoutMs = 5_000) {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    try {
      process.kill(pid, 0)
    } catch {
      return
    }
    if (Date.now() > deadline) assert.fail(`进程 ${pid} 在超时后仍然存活`)
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
}

test('runUpgrade reports a missing binary', async () => {
  const result = await runUpgrade({ binary: '/nonexistent/mopheus', timeoutMs: 5_000 })
  assert.equal(result.ok, false)
  assert.equal(result.code, 'binaryMissing')
})

test('runUpgrade closes stdin so a prompt cannot hang the request', async () => {
  // 脚本读 stdin：stdin 被关掉时立刻拿到 EOF，而不是等到超时。
  await withFakeCli('read line; echo "got:[$line]"; exit 0', async (binary) => {
    const result = await runUpgrade({ binary, timeoutMs: 5_000 })
    assert.equal(result.ok, true)
    assert.match(result.stdout, /got:\[\]/)
  })
})

test('runUpgrade passes --manifest-url only when it is overridden', async () => {
  await withFakeCli('echo "args: $*"', async (binary) => {
    const plain = await runUpgrade({ binary, timeoutMs: 10_000 })
    assert.match(plain.stdout, /args: upgrade\s*$/)

    const custom = await runUpgrade({ binary, manifestUrl: 'https://mirror.example/tools', timeoutMs: 10_000 })
    assert.match(custom.stdout, /args: upgrade --manifest-url https:\/\/mirror\.example\/tools\s*$/)
  })
})
