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
    return { createElement: () => null, useState: () => [undefined, () => {}], useEffect: () => {}, useCallback: (fn) => fn, useMemo: (fn) => fn() }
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
    return { createElement: () => null, useState: () => [undefined, () => {}], useEffect: () => {}, useCallback: (fn) => fn, useMemo: (fn) => fn() }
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
  const guard = readFileSync(new URL('../src/guard.js', import.meta.url), 'utf8')
  const codes = new Set()
  for (const text of [host, runner, upgrade, overview, guard]) {
    for (const match of text.matchAll(/RequestError\('([A-Za-z]+)'/g)) codes.add(match[1])
    for (const match of text.matchAll(/code:\s*(?:[A-Za-z?.]+\s*\?\?\s*)?'([A-Za-z]+)'/g)) codes.add(match[1])
  }
  assert.ok(codes.has('manifestUnreachable'), '应覆盖升级检测的错误码')
  assert.ok(codes.has('overviewFailed'), '应覆盖概览拉取的错误码')
  assert.ok(codes.has('invalidGuardValue'), '应覆盖守卫配置校验的错误码')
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

test('aggregateOverview keeps user attribution scoped to workspaces and builds agent leaderboard', () => {
  const { factory } = readDicts()
  const plugin = factory((name) => {
    assert.equal(name, 'react')
    return { createElement: () => null, useState: () => [undefined, () => {}], useEffect: () => {}, useCallback: (fn) => fn, useMemo: (fn) => fn() }
  })
  const overview = {
    windows: { today: '2026-12-04', from7d: '2026-11-28', from30d: '2026-11-05', fromHeatmap: '2026-07-04' },
    workspaces: [
      { id: 'ws-shared', name: 'mes-knowledge', agentCount: 2, skillCount: 5, scheduleJobCount: 1 },
      { id: 'ws-solo', name: 'SoloSpace', agentCount: 1, skillCount: 2, scheduleJobCount: 0 },
    ],
    byWorkspace: {
      'ws-shared': {
        models: { '1d': {}, '7d': {}, '30d': {} },
        daily: [
          { date: '2026-06-10', input: 100e6, output: 20e6, cacheRead: 380e6, cacheWrite: 0, calls: 10, completed: 10, failed: 0, durationMs: 400 },
          { date: '2026-12-01', input: 50e6, output: 10e6, cacheRead: 140e6, cacheWrite: 0, calls: 5, completed: 5, failed: 0, durationMs: 200 },
        ],
        users: {
          '1d': [],
          '7d': [],
          '30d': [
            { userId: 'u-owner', userName: '李华', input: 500e6, output: 100e6, cacheRead: 4420e6, cacheWrite: 0, calls: 261, completed: 257, failed: 4, durationMs: 1000 },
            { userId: 'u-peer', userName: 'yibiao.zhang', input: 200e6, output: 30e6, cacheRead: 1420e6, cacheWrite: 0, calls: 35, completed: 29, failed: 6, durationMs: 500 },
          ],
          all: [
            { userId: 'u-owner', userName: '李华', input: 800e6, output: 150e6, cacheRead: 7050e6, cacheWrite: 0, calls: 410, completed: 400, failed: 10, durationMs: 2000 },
          ],
        },
        agents: {
          '1d': [],
          '7d': [],
          '30d': [
            { agentId: 'a-shared', agentName: 'MES 企微收件智能体', ownerId: 'u-owner', input: 1000e6, output: 100e6, cacheRead: 9350e6, cacheWrite: 0, calls: 1009, completed: 936, failed: 73, durationMs: 2000 },
          ],
          all: [
            { agentId: 'a-shared', agentName: 'MES 企微收件智能体', ownerId: 'u-owner', input: 1500e6, output: 150e6, cacheRead: 14350e6, cacheWrite: 0, calls: 1500, completed: 1400, failed: 100, durationMs: 3000 },
          ],
        },
      },
      'ws-solo': {
        models: { '1d': {}, '7d': {}, '30d': {} },
        daily: [],
        users: {
          '1d': [],
          '7d': [],
          '30d': [
            { userId: 'u-solo', userName: '燕南飞', input: 20e6, output: 5e6, cacheRead: 185e6, cacheWrite: 0, calls: 12, completed: 11, failed: 1, durationMs: 300 },
          ],
        },
        agents: {
          '1d': [],
          '7d': [],
          '30d': [
            { agentId: 'a-solo', agentName: '售前情报分析师', ownerId: 'u-other', input: 20e6, output: 5e6, cacheRead: 185e6, cacheWrite: 0, calls: 12, completed: 11, failed: 1, durationMs: 300 },
          ],
        },
      },
    },
  }

  const data = plugin.aggregateOverview(overview, '__all__', true, '30d', '30d', '30d', '30d', (key) => key)

  const byUser = new Map(data.users.map((u) => [u.userId, u]))
  assert.equal(byUser.get('u-owner').topWorkspace.name, 'mes-knowledge')
  assert.equal(byUser.get('u-peer').topWorkspace.name, 'mes-knowledge')
  assert.equal(byUser.get('u-solo').topWorkspace.name, 'SoloSpace')
  assert.equal('topAgent' in byUser.get('u-owner'), false)

  // 独立智能体排行完整呈现全区聚合用量（10.45B）与所属工作区。
  assert.equal(data.agents.length, 2)
  const sharedAgent = data.agents.find((a) => a.agentId === 'a-shared')
  assert.equal(sharedAgent.workspaceName, 'mes-knowledge')
  assert.equal(sharedAgent.tokens, 10450e6)

  // 全量窗口应汇总 30 天之外的历史数据。
  const allData = plugin.aggregateOverview(overview, '__all__', true, '30d', 'all', 'all', 'all', (key) => key)
  assert.equal(allData.workspaceRankings.find((w) => w.id === 'ws-shared').tokens, 700e6)
  assert.equal(allData.agents.find((a) => a.agentId === 'a-shared').tokens, 16000e6)
  assert.equal(allData.users.find((u) => u.userId === 'u-owner').tokens, 8000e6)
})

test('OverviewTab keeps usage bars and heatmap while LeaderboardTab renders all three rankings', () => {
  const { factory } = readDicts()
  const collectText = (node) => {
    if (node === null || node === undefined || typeof node === 'boolean') return ''
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) return node.map(collectText).join(' ')
    if (typeof node === 'object') return collectText(node.children)
    return ''
  }
  const plugin = factory((name) => {
    assert.equal(name, 'react')
    return {
      createElement: (type, props, ...children) => ({ type, props, children }),
      useState: (initial) => [initial, () => {}],
      useEffect: () => {},
      useCallback: (fn) => fn,
    }
  })
  const overview = {
    windows: { today: '2026-12-04', from7d: '2026-11-28', from30d: '2026-11-05', fromHeatmap: '2026-07-04' },
    workspaces: [
      { id: 'ws-1', name: 'mes-knowledge', agentCount: 2, skillCount: 5, scheduleJobCount: 1 },
    ],
    byWorkspace: {
      'ws-1': {
        models: { '1d': {}, '7d': {}, '30d': { 'MiniMax-M3': { input: 100, output: 50, cacheRead: 200, cacheWrite: 0 } } },
        daily: [{ date: '2026-12-04', input: 100, output: 50, cacheRead: 200, cacheWrite: 0, calls: 3, completed: 3, failed: 0, durationMs: 1200 }],
        users: {
          '1d': [],
          '7d': [],
          '30d': [{ userId: 'u1', userName: 'Alice', input: 100, output: 50, cacheRead: 200, cacheWrite: 0, calls: 3, completed: 3, failed: 0, durationMs: 1200 }],
        },
        agents: {
          '1d': [],
          '7d': [],
          '30d': [{ agentId: 'a1', agentName: 'BotA', ownerId: 'u1', input: 100, output: 50, cacheRead: 200, cacheWrite: 0, calls: 3, completed: 3, failed: 0, durationMs: 1200 }],
        },
      },
    },
  }
  const t = (key) => key

  const overviewText = collectText(plugin.OverviewTab({
    overview,
    overviewLoading: false,
    overviewError: null,
    onRetry: () => {},
    workspaceFilter: '__all__',
    includeCache: true,
    heatmapMetric: 'calls',
    setHeatmapMetric: () => {},
    t,
  }))
  assert.ok(overviewText.includes('kpiWorkspaces'))
  assert.ok(overviewText.includes('usageCardTitle'))
  assert.ok(overviewText.includes('trendModeDaily'))
  assert.ok(overviewText.includes('modelBreakdown'))
  assert.ok(overviewText.includes('heatmapTitle'))
  assert.ok(!overviewText.includes('trendModeModels'))
  assert.ok(!overviewText.includes('leaderboardTitle'))

  // 切换到「当日」窗口时，若有 hourly 分桶则展示 24 小时分模型趋势，否则回退当日模型分布。
  const todayPlugin = factory((name) => {
    assert.equal(name, 'react')
    return {
      createElement: (type, props, ...children) => ({ type, props, children }),
      useState: (initial) => [initial === '30d' ? '1d' : initial, () => {}],
      useEffect: () => {},
      useCallback: (fn) => fn,
    }
  })
  const hourly = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    calls: hour === 14 ? 2 : 0,
    models: hour === 14 ? { 'MiniMax-M4': { input: 80, output: 20, cacheRead: 100, cacheWrite: 0 } } : {},
  }))
  const todayHourlyOverview = {
    ...overview,
    byWorkspace: {
      'ws-1': {
        ...overview.byWorkspace['ws-1'],
        hourly,
        models: {
          ...overview.byWorkspace['ws-1'].models,
          '1d': { 'MiniMax-M4': { input: 80, output: 20, cacheRead: 100, cacheWrite: 0 } },
        },
      },
    },
  }
  const todayHourlyText = collectText(todayPlugin.OverviewTab({
    overview: todayHourlyOverview,
    overviewLoading: false,
    overviewError: null,
    onRetry: () => {},
    workspaceFilter: '__all__',
    includeCache: true,
    heatmapMetric: 'calls',
    setHeatmapMetric: () => {},
    t,
  }))
  assert.ok(todayHourlyText.includes('trendTitleHourly'))
  assert.ok(todayHourlyText.includes('14:00'))

  const todayFallbackOverview = {
    ...overview,
    byWorkspace: {
      'ws-1': {
        ...overview.byWorkspace['ws-1'],
        models: {
          ...overview.byWorkspace['ws-1'].models,
          '1d': { 'MiniMax-M3': { input: 60, output: 20, cacheRead: 100, cacheWrite: 0 } },
        },
      },
    },
  }
  const todayText = collectText(todayPlugin.OverviewTab({
    overview: todayFallbackOverview,
    overviewLoading: false,
    overviewError: null,
    onRetry: () => {},
    workspaceFilter: '__all__',
    includeCache: true,
    heatmapMetric: 'calls',
    setHeatmapMetric: () => {},
    t,
  }))
  assert.ok(todayText.includes('trendTitleTodayModels'))
  assert.ok(todayText.includes('MiniMax-M3'))

  const leaderboardOverview = {
    ...overview,
    byWorkspace: {
      'ws-1': {
        ...overview.byWorkspace['ws-1'],
        taskInsights: {
          '1d': null,
          '7d': null,
          '30d': {
            summary: {
              taskCount: 3,
              completedCount: 2,
              failedCount: 1,
              failedInput: 20,
              failedOutput: 10,
              failedCacheRead: 50,
              failedCacheWrite: 0,
              totalDurationMs: 1200,
              maxPeakMemoryBytes: 128 * 1024 * 1024,
              totalReadBytes: 1024,
              totalWriteBytes: 4096,
              sources: {
                member: { calls: 2, input: 80, output: 40, cacheRead: 150, cacheWrite: 0 },
                scheduled: { calls: 1, input: 20, output: 10, cacheRead: 50, cacheWrite: 0 },
                subtask: { calls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
              },
            },
            userAgents: [
              {
                userId: 'u1',
                agentId: 'a1',
                agentName: 'BotA',
                triggerSource: 'member',
                calls: 2,
                completed: 2,
                failed: 0,
                durationMs: 800,
                input: 80,
                output: 40,
                cacheRead: 150,
                cacheWrite: 0,
                models: { 'MiniMax-M4': { input: 80, output: 40, cacheRead: 150, cacheWrite: 0 } },
              },
            ],
            topTasks: [
              {
                id: 't1',
                agentId: 'a1',
                agentName: 'BotA',
                userId: 'u1',
                ticketNumber: 12,
                ticketTitle: '巡检任务',
                status: 'completed',
                triggerSource: 'member',
                runtimeName: 'claude',
                primaryModel: 'MiniMax-M4',
                createdAt: '2026-12-04T10:00:00+08:00',
                durationMs: 500,
                peakMemoryBytes: 128 * 1024 * 1024,
                readBytes: 1024,
                writeBytes: 4096,
                input: 80,
                output: 40,
                cacheRead: 150,
                cacheWrite: 0,
              },
            ],
          },
        },
      },
    },
  }

  const leaderboardText = collectText(plugin.LeaderboardTab({
    overview: leaderboardOverview,
    overviewLoading: false,
    overviewError: null,
    onRetry: () => {},
    workspaceFilter: '__all__',
    setWorkspaceFilter: () => {},
    includeCache: true,
    userWindow: '30d',
    setUserWindow: () => {},
    t,
  }))
  assert.ok(leaderboardText.includes('wsLeaderboardTitle'))
  assert.ok(leaderboardText.includes('agentLeaderboardTitle'))
  assert.ok(leaderboardText.includes('leaderboardTitle'))
  assert.ok(leaderboardText.includes('winAll'))
  assert.ok(leaderboardText.includes('taskInsightsTitle'))
  assert.ok(leaderboardText.includes('userAgentMatrixTitle'))
  assert.ok(leaderboardText.includes('topTasksTitle'))
  assert.ok(leaderboardText.includes('Alice → BotA'))
  assert.ok(leaderboardText.includes('#12 巡检任务'))
  assert.ok(!leaderboardText.includes('topAgentLabel'))
  assert.ok(!leaderboardText.includes('usageCardTitle'))
})

test('ConsoleTab includes GuardConfigCard alongside CLI runner and upgrade panel', () => {
  const { factory } = readDicts()
  const collectText = (node) => {
    if (node === null || node === undefined || typeof node === 'boolean') return ''
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) return node.map(collectText).join(' ')
    if (typeof node === 'object') {
      const own = typeof node.type === 'function' ? collectText(node.type(node.props ?? {})) : ''
      return `${own} ${collectText(node.children)}`
    }
    return ''
  }
  const states = []
  const refs = []
  let hookCursor = 0
  let refCursor = 0
  const plugin = factory((name) => {
    assert.equal(name, 'react')
    return {
      createElement: (type, props, ...children) => ({ type, props, children }),
      useState: (initial) => {
        const idx = hookCursor++
        if (!(idx in states)) states[idx] = typeof initial === 'function' ? initial() : initial
        const setState = (updater) => {
          states[idx] = typeof updater === 'function' ? updater(states[idx]) : updater
        }
        return [states[idx], setState]
      },
      useRef: (initial) => {
        const idx = refCursor++
        if (!(idx in refs)) refs[idx] = { current: initial }
        return refs[idx]
      },
      useEffect: () => {},
      useCallback: (fn) => fn,
      useMemo: (fn) => fn(),
    }
  })

  const renderTree = () => {
    hookCursor = 0
    refCursor = 0
    const expand = (node) => {
      if (node === null || node === undefined || typeof node !== 'object') return node
      if (Array.isArray(node)) return node.map(expand)
      if (typeof node.type === 'function') return expand(node.type(node.props ?? {}))
      return { ...node, children: node.children.map(expand) }
    }
    return expand(plugin.ConsoleTab({
      profile: 'default',
      workspaces: [{ id: 'ws-1', name: 'mes-knowledge' }],
      workspaceFilter: '__all__',
      selected: { name: 'default', workspaceId: 'ws-1' },
      binary: '/usr/local/bin/mopheus',
      version: '2.2.18',
      upgrade: null,
      upgradeError: null,
      checking: false,
      confirming: false,
      upgrading: false,
      upgradeRun: null,
      setConfirming: () => {},
      checkUpgrade: () => {},
      startUpgrade: () => {},
      command: 'ticket list --limit 10',
      setCommand: () => {},
      running: false,
      canRun: true,
      run: () => {},
      result: null,
      t: (k) => k,
    }))
  }

  const findById = (node, id) => {
    if (!node || typeof node !== 'object') return null
    if (Array.isArray(node)) {
      for (const item of node) {
        const hit = findById(item, id)
        if (hit) return hit
      }
      return null
    }
    if (node.props?.id === id) return node
    return findById(node.children, id)
  }

  let tree = renderTree()
  const text = collectText(tree)
  assert.ok(text.includes('cliVersion'))
  assert.ok(text.includes('guardTitle'))
  assert.ok(text.includes('guardWorkspace'))
  assert.ok(text.includes('mes-knowledge'))
  assert.ok(text.includes('command'))

  // 选择 Agent 后再选择 Runtime 必须互斥清空对方，避免 CLI 报 mutually exclusive 错误。
  findById(tree, 'dsh-mopheus-guard-ag').props.onChange({ target: { value: 'ag-1' } })
  tree = renderTree()
  assert.equal(findById(tree, 'dsh-mopheus-guard-ag').props.value, 'ag-1')
  assert.equal(findById(tree, 'dsh-mopheus-guard-rt').props.value, '')

  findById(tree, 'dsh-mopheus-guard-rt').props.onChange({ target: { value: 'rt-1' } })
  tree = renderTree()
  assert.equal(findById(tree, 'dsh-mopheus-guard-rt').props.value, 'rt-1')
  assert.equal(findById(tree, 'dsh-mopheus-guard-ag').props.value, '')
})
