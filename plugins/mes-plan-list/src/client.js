/**
 * 浏览器半边：把「实施计划」注册成 DSH 的全局面板。
 *
 * - `sidebar.panellist`：左侧栏入口行。图标和名称由外壳渲染，选中态、固定/取消
 *   固定、More 菜单也都由外壳提供，不再自己往 DOM 里插节点。
 * - `main`（keyed）：中央面板，key 与入口 id 相同；点击入口时布局服务按 id 切到
 *   它，切回会话时入口自动取消选中。
 *
 * 页面本身仍由 Host 半边在 /plugins/mes-plan-list 提供，这里用 iframe 承载：页面
 * 是一个独立 HTML 文档，拿不到外壳的 CSS 变量，因此由这里观察外壳的明暗并通过
 * postMessage 推给它。若以后把页面改写成 React 组件，只需替换 `PlanPanel`，入口
 * 的注册方式不变。
 *
 * DSH 的 client bundle 必须通过 window.__ModuleLoader__.load 自注册，且工厂内
 * 使用 CommonJS 形态导出。React 来自浏览器的模块表，不需要额外安装。
 */
window.__ModuleLoader__.load({
  id: 'mes-plan-list',
  factory: (require) => {
    const React = require('react')
    const h = React.createElement

    const PANEL_ID = 'mes-plan-list'
    const PAGE_PATH = '/plugins/mes-plan-list'
    const NS = 'mes-plan-list'

    const zh = { panel: '实施计划', frameTitle: 'MES 实施计划' }
    const en = { panel: 'MES Plans', frameTitle: 'MES plan list' }

    /** 左侧栏入口图标；尺寸由外壳给（展开 16px / 收起 18px），颜色跟随当前行。 */
    function PanelIcon({ size = 16 }) {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.3,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        style: { display: 'block' },
      },
        h('rect', { x: 2.5, y: 2, width: 11, height: 12, rx: 1.5 }),
        h('path', { d: 'M5.5 5.5h5M5.5 8h5M5.5 10.5h3' }),
      )
    }

    /** 由外壳背景色的亮度推断当前是明色还是暗色主题。 */
    function themeMode() {
      if (typeof document === 'undefined') return undefined
      const parts = getComputedStyle(document.body).backgroundColor.match(/\d+(?:\.\d+)?/g)
      if (parts === null || parts.length < 3) return undefined
      const [red, green, blue] = parts.map(Number)
      return (red * 299 + green * 587 + blue * 114) / 1000 < 128 ? 'dark' : 'light'
    }

    /** 中央面板：整块 iframe，首次选中时才挂载页面。 */
    function PlanPanel({ title }) {
      const frameRef = React.useRef(null)

      React.useEffect(() => {
        const frame = frameRef.current
        if (frame === null) return undefined
        const pushTheme = () => {
          const mode = themeMode()
          if (mode !== undefined) frame.contentWindow?.postMessage({ mesPlanTheme: mode }, location.origin)
        }
        frame.addEventListener('load', pushTheme)
        // 主题切换只改 documentElement 上的属性，观察它比观察 body 稳定。
        const observer = new MutationObserver(pushTheme)
        observer.observe(document.documentElement, { attributes: true })
        pushTheme()
        return () => {
          observer.disconnect()
          frame.removeEventListener('load', pushTheme)
        }
      }, [])

      return h('div', {
        style: { display: 'flex', flex: '1 1 auto', minWidth: 0, minHeight: 0 },
      }, h('iframe', {
        ref: frameRef,
        src: PAGE_PATH,
        title,
        style: {
          flex: '1 1 auto',
          display: 'block',
          width: '100%',
          height: '100%',
          border: 0,
          background: 'var(--dsw-alias-bg-base, #fff)',
        },
      }))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'mes-plan-list: 面板文案')
        const t = ctx.locale.bind(NS)

        const Panel = () => h(PlanPanel, { title: t('frameTitle') })

        ctx.slots.inject('main', () => ctx.slots.register(
          { name: 'main', key: PANEL_ID, locale: NS },
          Panel,
        ))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL_ID, order: 20, label: () => t('panel'), locale: NS },
          PanelIcon,
        ))
      },
    }
  },
})
