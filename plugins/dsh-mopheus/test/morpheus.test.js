import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  buildInvocation,
  DEFAULT_TIMEOUT_MS,
  MAX_TIMEOUT_MS,
  normalizeTimeout,
  parseVersion,
  RequestError,
  resolveBinary,
  runMorpheus,
  splitArgs,
  validateRunRequest,
} from '../src/morpheus.js'

test('splitArgs splits a plain command', () => {
  assert.deepEqual(splitArgs('ticket list --limit 10'), ['ticket', 'list', '--limit', '10'])
})

test('splitArgs keeps quoted values together', () => {
  assert.deepEqual(
    splitArgs(`ticket create --title "Bug fix" --body 'line one'`),
    ['ticket', 'create', '--title', 'Bug fix', '--body', 'line one'],
  )
})

test('splitArgs keeps an empty quoted argument', () => {
  assert.deepEqual(splitArgs('ticket create --title ""'), ['ticket', 'create', '--title', ''])
})

test('splitArgs supports backslash escapes outside quotes', () => {
  assert.deepEqual(splitArgs('ticket create --title a\\ b'), ['ticket', 'create', '--title', 'a b'])
  assert.deepEqual(splitArgs('ticket create --title a\\\\b'), ['ticket', 'create', '--title', 'a\\b'])
})

test('splitArgs keeps backslashes inside single quotes', () => {
  assert.deepEqual(splitArgs("ticket create --body 'line1\\nline2'"), ['ticket', 'create', '--body', 'line1\\nline2'])
  assert.deepEqual(splitArgs("ticket create --path 'C:\\tmp'"), ['ticket', 'create', '--path', 'C:\\tmp'])
})

test('splitArgs escapes only quote and backslash inside double quotes', () => {
  assert.deepEqual(splitArgs('ticket create --title "say \\"hi\\""'), ['ticket', 'create', '--title', 'say "hi"'])
  assert.deepEqual(splitArgs('ticket create --path "C:\\tmp"'), ['ticket', 'create', '--path', 'C:\\tmp'])
})

test('splitArgs rejects empty input and an unterminated quote', () => {
  assert.throws(() => splitArgs('   '), RequestError)
  assert.throws(() => splitArgs('ticket list --title "oops'), RequestError)
  assert.throws(() => splitArgs("ticket list --title 'oops"), RequestError)
})

test('splitArgs reports a machine-readable code', () => {
  assert.throws(() => splitArgs(''), (error) => error.code === 'emptyCommand')
  assert.throws(() => splitArgs('a "b'), (error) => error.code === 'unterminatedQuote')
})

test('validateRunRequest accepts a known shape', () => {
  assert.deepEqual(
    validateRunRequest({ profile: 'prod', command: 'workspace list -o json' }),
    { profile: 'prod', args: ['workspace', 'list', '-o', 'json'] },
  )
})

test('validateRunRequest rejects a bad profile', () => {
  for (const profile of ['', 'a b', 'a/b', 42, null, undefined]) {
    assert.throws(() => validateRunRequest({ profile, command: 'workspace list' }), RequestError)
  }
})

test('validateRunRequest refuses to let the command choose the profile', () => {
  assert.throws(() => validateRunRequest({ profile: 'prod', command: 'workspace list --profile dev' }), RequestError)
  assert.throws(() => validateRunRequest({ profile: 'prod', command: 'workspace list --profile=dev' }), RequestError)
  assert.throws(
    () => validateRunRequest({ profile: 'prod', command: 'workspace list --profile dev' }),
    (error) => error.code === 'profileInCommand',
  )
})

test('validateRunRequest rejects non-object bodies', () => {
  for (const body of [null, [], 'x', 1]) {
    assert.throws(() => validateRunRequest(body), RequestError)
  }
})

test('buildInvocation puts --profile before the subcommand', () => {
  assert.deepEqual(buildInvocation('prod', ['workspace', 'list']), ['--profile', 'prod', 'workspace', 'list'])
})

test('parseVersion reads the first line of mopheus version', () => {
  assert.equal(parseVersion('mopheus version 2.2.17\ncommit: abc'), '2.2.17')
  assert.equal(parseVersion('not a version'), null)
})

test('normalizeTimeout clamps and defaults', () => {
  assert.equal(normalizeTimeout(undefined), DEFAULT_TIMEOUT_MS)
  assert.equal(normalizeTimeout(Number.NaN), DEFAULT_TIMEOUT_MS)
  assert.equal(normalizeTimeout(500), 1_000)
  assert.equal(normalizeTimeout(999_999), MAX_TIMEOUT_MS)
})

test('resolveBinary prefers an explicit path, then the environment, then local paths', () => {
  assert.equal(resolveBinary('/custom/mopheus', {}, () => false), '/custom/mopheus')
  assert.equal(resolveBinary('', { MORPHEUS_BIN: '/env/mopheus' }, () => false), '/env/mopheus')
  const local = resolveBinary('', {}, (path) => path.endsWith('/.local/bin/mopheus'))
  assert.ok(local.endsWith('/.local/bin/mopheus'))
  assert.equal(resolveBinary('', {}, () => false), 'mopheus')
})

test('runMorpheus reports success and a non-zero exit code', async () => {
  const success = await runMorpheus(process.execPath, ['-e', 'process.stdout.write("ok")'], { timeoutMs: 5_000 })
  assert.equal(success.ok, true)
  assert.equal(success.stdout, 'ok')

  const failure = await runMorpheus(process.execPath, ['-e', 'process.exit(3)'], { timeoutMs: 5_000 })
  assert.equal(failure.ok, false)
  assert.equal(failure.exitCode, 3)
})

test('runMorpheus reports a missing binary without throwing', async () => {
  const result = await runMorpheus('/nonexistent/mopheus', ['version'], { timeoutMs: 5_000 })
  assert.equal(result.ok, false)
  assert.equal(result.code, 'binaryMissing')
  assert.match(result.error, /找不到 mopheus 可执行文件/)
})
