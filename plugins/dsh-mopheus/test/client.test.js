/**
 * 浏览器半边的契约检查：module 自注册形态、apply 注册的两个 slot，以及两种语言
 * 词典的键是否一致。这里不渲染组件——渲染与视觉验证留给真实页面。
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const source = readFileSync(new URL('../src/client.js', import.meta.url), 'utf8')

/** 在没有浏览器的环境里加载工厂：只需要 window.__ModuleLoader__ 和 react 桩。 */
function loadFactory() {
  const registrations = []
  globalThis.window = {
    __ModuleLoader__: {
      load(entry) {
        registrations.push(entry)
      },
    },
  }
  const module = { exports: {} }
  const require = (name) => {
    assert.equal(name, 'react', 'client 只应依赖浏览器模块表里的 react')
    return { createElement: () => null, useState: () => [undefined, () => {}], useEffect: () => {}, useCallback: (fn) => fn }
  }
  // eslint-disable-next-line no-new-func
  new Function('window', 'require', source)(globalThis.window, require)
  assert.equal(registrations.length, 1, 'client 必须自注册一次')
  assert.equal(registrations[0].id, 'dsh-mopheus')
  return registrations[0].factory
}

/** 取出 EN / ZH 词典对象，用于键一致性检查。 */
function readDicts() {
  const factory = loadFactory()
  const en = /const EN = \{([\s\S]*?)\n    \}\n\n    const ZH/.exec(source)
  const zh = /const ZH = \{([\s\S]*?)\n    \}\n\n    const QUICK/.exec(source)
  assert.ok(en !== null && zh !== null, '应能定位到两份词典')
  const keys = (block) => [...block.matchAll(/^\s{6}([A-Za-z][A-Za-z0-9]*):/gm)].map((match) => match[1])
  return { factory, en: keys(en[1]), zh: keys(zh[1]) }
}

test('client registers itself under the package name', () => {
  const factory = loadFactory()
  assert.equal(typeof factory, 'function')
})

test('apply registers the sidebar icon and the central panel on the same id', () => {
  const { factory } = readDicts()
  const module = factory((name) => {
    assert.equal(name, 'react')
    return { createElement: () => null, useState: () => [undefined, () => {}], useEffect: () => {}, useCallback: (fn) => fn }
  })

  assert.deepEqual(module.inject, ['slots', 'locale'])

  const registered = []
  const entries = []
  const effects = []
  const ctx = {
    effect(fn) {
      const dispose = fn()
      effects.push(dispose)
      return dispose
    },
    get() {
      return undefined
    },
    locale: {
      register: () => () => {},
      bind: () => (key) => key,
    },
    slots: {
      inject(slot, callback) {
        registered.push(slot)
        callback()
      },
      register(options, component) {
        entries.push({ options, component })
        return () => {}
      },
    },
  }

  module.apply(ctx)

  assert.deepEqual([...registered].sort(), ['main', 'sidebar.panellist'])

  const main = entries.find((item) => item.options.name === 'main')
  const icon = entries.find((item) => item.options.name === 'sidebar.panellist')
  assert.ok(main !== undefined && icon !== undefined, '两个 slot 都应完成注册')
  // 侧边栏图标的 id 必须和中央面板的 key 相同，宿主才接得上点击。
  assert.equal(icon.options.id, main.options.key)
  assert.equal(icon.options.id, 'dsh-mopheus')
  assert.equal(typeof icon.options.label, 'function')
  assert.equal(typeof icon.component, 'function')
  assert.equal(typeof main.component, 'function')
  for (const dispose of effects) if (typeof dispose === 'function') dispose()
})

test('English and Chinese dictionaries define the same keys', () => {
  const { en, zh } = readDicts()
  assert.ok(en.length > 30, '词典不应为空')
  assert.deepEqual([...en].sort(), [...zh].sort())
})

test('every quick query label exists in both dictionaries', () => {
  const { en } = readDicts()
  const quickKeys = [...source.matchAll(/\{ key: '(q[A-Za-z]+)'/g)].map((match) => match[1])
  assert.ok(quickKeys.length > 0)
  for (const key of quickKeys) assert.ok(en.includes(key), `缺少快捷查询文案 ${key}`)
})

test('every error code the Host can return has a dictionary entry', async () => {
  const { en } = readDicts()
  const host = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8')
  const runner = readFileSync(new URL('../src/morpheus.js', import.meta.url), 'utf8')
  const upgrade = readFileSync(new URL('../src/upgrade.js', import.meta.url), 'utf8')
  const overview = readFileSync(new URL('../src/overview.js', import.meta.url), 'utf8')
  const codes = new Set()
  for (const text of [host, runner, upgrade, overview]) {
    for (const match of text.matchAll(/RequestError\('([A-Za-z]+)'/g)) codes.add(match[1])
    for (const match of text.matchAll(/code:\s*(?:[A-Za-z?.]+\s*\?\?\s*)?'([A-Za-z]+)'/g)) codes.add(match[1])
  }
  assert.ok(codes.has('manifestUnreachable'), '应覆盖升级检测的错误码')
  assert.ok(codes.has('overviewFailed'), '应覆盖概览拉取的错误码')
  for (const code of codes) {
    const key = 'err' + code.charAt(0).toUpperCase() + code.slice(1)
    assert.ok(en.includes(key), `Host 的错误码 ${code} 没有对应的 ${key} 文案`)
  }
})

test('the panel stylesheet uses only theme tokens for color and readable compact desktop sizes', () => {
  const css = /const CSS = `([\s\S]*?)`\n/.exec(source)
  assert.ok(css !== null)
  // 允许的只有 --dsw-* / --ds-* 变量；写死的颜色只应出现在 var() 的兜底值里。
  const literals = [...css[1].matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((match) => match[0])
  assert.deepEqual(literals, [], '样式里不应出现写死的颜色值')
  assert.ok(css[1].includes('--dsw-alias-bg-base'))
  assert.ok(css[1].includes('--dsw-font-family'))
  const sizes = [...css[1].matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map((match) => Number(match[1]))
  assert.ok(sizes.length > 0)
  for (const size of sizes) {
    assert.ok(size >= 11, `样式字号 ${size}px 不应低于 11px`)
  }
})
