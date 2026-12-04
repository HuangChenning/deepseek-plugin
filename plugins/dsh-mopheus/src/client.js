/**
 * 浏览器半边：左侧栏的 Mopheus 图标 + 中央面板。
 *
 * 左侧栏入口注册在 `sidebar.panellist`，中央面板注册在 `main`；两者的 id/key
 * 相同，宿主会把点击图标的动作接到该面板上。面板通过同源 HTTP 路由与 Host
 * 半边通信，不依赖动态 runner 的 `host.call`。
 *
 * 本文件是手写的 Client module：DSH 的浏览器包必须通过
 * `window.__ModuleLoader__.load` 自注册，工厂内用 CommonJS 形态导出。
 */
window.__ModuleLoader__.load({
  id: 'dsh-mopheus',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const PANEL_ID = 'dsh-mopheus'
    const NS = 'dsh-mopheus'
    const API = '/api/dsh-mopheus'
    const STORAGE_KEY = 'dsh-mopheus.profile'

    const EN = {
      title: 'Mopheus',
      subtitle: 'Inspect Mopheus profiles and run mopheus CLI commands against the selected profile.',
      profile: 'Profile',
      cliActive: 'CLI active',
      refresh: 'Refresh',
      running: 'Running…',
      run: 'Run',
      command: 'Command',
      placeholder: 'e.g. ticket list --limit 10',
      output: 'Output',
      empty: 'Enter a mopheus subcommand and press Run. The selected profile is applied automatically.',
      quick: 'Quick queries',
      server: 'Server',
      workspace: 'Workspace',
      binary: 'Binary',
      noToken: 'This profile has no token.',
      cliVersion: 'CLI version',
      checkUpdate: 'Check for updates',
      checking: 'Checking…',
      releasedAt: 'Released',
      upgradeTo: 'Upgrade to',
      upgradeConfirm: 'This downloads the new release and replaces the mopheus executable on this machine.',
      upgradeConfirmYes: 'Confirm upgrade',
      cancel: 'Cancel',
      upgrading: 'Upgrading…',
      upgradeDone: 'Upgrade finished.',
      upgradeFailed: 'The upgrade failed.',
      upToDate: 'The mopheus CLI is up to date.',
      upgradeUnknown: 'The versions could not be compared.',
      exit: 'Exit code',
      stdout: 'stdout',
      stderr: 'stderr',
      noOutput: 'The command returned no output.',
      note: 'Commands run with --profile <selected> and can change Mopheus resources.',
      retry: 'Retry',
      noProfiles: 'No mopheus profiles found. Check that the mopheus CLI is installed and signed in.',
      loading: 'Loading…',
      qWorkspaces: 'Workspaces',
      qTickets: 'Tickets',
      qAgents: 'Agents',
      qProjects: 'Projects',
      qTeams: 'Teams',
      qSkills: 'Skills',
      qJobs: 'Jobs',
      qInbox: 'Inbox',
      qUsage: 'Usage',
      copy: 'Copy',
      copied: 'Copied',
      errBinaryMissing: 'The mopheus executable was not found. Set config.binary or MORPHEUS_BIN, or install the CLI.',
      errTimeout: 'The command timed out. Raise timeoutMs (or upgradeTimeoutMs for an upgrade) in the plugin configuration if it is expected to be slow.',
      errSpawnFailed: 'The command could not be started.',
      errStateFailed: 'Could not read the profile list.',
      errBadProfileList: 'The CLI returned an unreadable profile list.',
      errMethodNotAllowed: 'Unsupported request method.',
      errBadContentType: 'The request must be sent as application/json.',
      errBadJson: 'The request body was not valid JSON.',
      errBodyTooLarge: 'The request body was too large.',
      errInvalidBody: 'The request body was not a JSON object.',
      errInvalidCommand: 'The command must be text.',
      errInvalidProfile: 'Select a valid profile.',
      errEmptyCommand: 'Enter a mopheus subcommand.',
      errCommandTooLong: 'The command is too long.',
      errUnterminatedQuote: 'A quote in the command is not closed.',
      errTooManyArgs: 'The command has too many arguments.',
      errArgTooLong: 'One argument is too long.',
      errProfileInCommand: 'The profile is chosen with the selector; remove --profile from the command.',
      errManifestUnreachable: 'The release manifest could not be read.',
      errBadManifest: 'The release manifest has no mopheus version.',
      errUpgradeInProgress: 'An upgrade is already running.',
      errHttp: 'The request failed.',
    }

    const ZH = {
      title: 'Mopheus',
      subtitle: '查看 Mopheus profile，并用 mopheus CLI 在所选 profile 上执行命令。',
      profile: 'Profile',
      cliActive: 'CLI 当前',
      refresh: '刷新',
      running: '执行中…',
      run: '运行',
      command: '命令',
      placeholder: '例如 ticket list --limit 10',
      output: '输出',
      empty: '输入 mopheus 子命令后点击运行，所选 profile 会自动带上。',
      quick: '快捷查询',
      server: '服务端',
      workspace: '工作区',
      binary: '可执行文件',
      noToken: '该 profile 没有 token。',
      cliVersion: 'CLI 版本',
      checkUpdate: '检查更新',
      checking: '检查中…',
      releasedAt: '发布时间',
      upgradeTo: '升级到',
      upgradeConfirm: '将下载新版本并替换本机的 mopheus 可执行文件。',
      upgradeConfirmYes: '确认升级',
      cancel: '取消',
      upgrading: '升级中…',
      upgradeDone: '升级完成。',
      upgradeFailed: '升级失败。',
      upToDate: 'mopheus CLI 已是最新版本。',
      upgradeUnknown: '无法比较版本。',
      exit: '退出码',
      stdout: '标准输出',
      stderr: '标准错误',
      noOutput: '命令没有返回输出。',
      note: '命令以 --profile <所选> 执行，可能修改 Mopheus 资源。',
      retry: '重试',
      noProfiles: '没有找到 mopheus profile。请确认 mopheus CLI 已安装并登录。',
      loading: '加载中…',
      qWorkspaces: '工作区',
      qTickets: '工单',
      qAgents: '代理',
      qProjects: '项目',
      qTeams: '团队',
      qSkills: '技能',
      qJobs: '任务',
      qInbox: '收件箱',
      qUsage: '用量',
      copy: '复制',
      copied: '已复制',
      errBinaryMissing: '找不到 mopheus 可执行文件。请配置 config.binary 或 MORPHEUS_BIN，或安装 CLI。',
      errTimeout: '命令超时。若该命令本来就慢，请在插件配置里调大 timeoutMs（升级则是 upgradeTimeoutMs）。',
      errSpawnFailed: '命令无法启动。',
      errStateFailed: '读取 profile 列表失败。',
      errBadProfileList: 'CLI 返回的 profile 列表无法解析。',
      errMethodNotAllowed: '不支持的请求方法。',
      errBadContentType: '请求必须以 application/json 发送。',
      errBadJson: '请求体不是有效 JSON。',
      errBodyTooLarge: '请求体过大。',
      errInvalidBody: '请求体不是 JSON 对象。',
      errInvalidCommand: '命令必须是文本。',
      errInvalidProfile: '请选择有效的 profile。',
      errEmptyCommand: '请输入 mopheus 子命令。',
      errCommandTooLong: '命令过长。',
      errUnterminatedQuote: '命令中的引号没有闭合。',
      errTooManyArgs: '命令参数过多。',
      errArgTooLong: '单个参数过长。',
      errProfileInCommand: 'profile 由选择器决定，请从命令里去掉 --profile。',
      errManifestUnreachable: '无法读取发布清单。',
      errBadManifest: '发布清单里没有 mopheus 版本。',
      errUpgradeInProgress: '已有升级在进行中。',
      errHttp: '请求失败。',
    }

    const QUICK = [
      { key: 'qWorkspaces', command: 'workspace list -o json' },
      { key: 'qTickets', command: 'ticket list -o json' },
      { key: 'qAgents', command: 'agent list -o json' },
      { key: 'qProjects', command: 'project list -o json' },
      { key: 'qTeams', command: 'team list -o json' },
      { key: 'qSkills', command: 'skill list -o json' },
      { key: 'qJobs', command: 'job list -o json' },
      { key: 'qInbox', command: 'inbox list -o json' },
      { key: 'qUsage', command: 'usage summary -o json' },
    ]

    const CSS = `
.mopheus-root {
  box-sizing: border-box;
  height: 100%;
  overflow: auto;
  padding: calc(24px + var(--dsh-frame-top-clearance, 0px)) clamp(16px, 4vw, 40px) 48px;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
  font-size: 13px;
  line-height: 1.5;
}
.mopheus-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.mopheus-title { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.01em; }
.mopheus-sub { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; max-width: 64ch; }
.mopheus-head-actions { display: flex; gap: 8px; flex: none; }
.mopheus-card { margin-top: 16px; padding: 16px; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; }
.mopheus-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.mopheus-label { color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 500; }
.mopheus-muted { color: var(--dsw-alias-label-secondary); margin: 8px 0 0; }
.mopheus-warn { color: var(--dsw-alias-state-warn-primary); margin: 8px 0 0; }
.mopheus-error { color: var(--dsw-alias-state-error-primary); }
.mopheus-select {
  height: 32px; min-width: 200px; padding: 0 10px;
  color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px;
  font: inherit; font-size: 13px; outline: none;
}
.mopheus-select:focus { border-color: var(--dsw-alias-brand-primary); }
.mopheus-btn {
  height: 32px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary);
  font: inherit; font-size: 12px; font-weight: 500; cursor: pointer; transition: background 120ms ease;
}
.mopheus-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-overlay); }
.mopheus-btn:disabled { opacity: 0.5; cursor: default; }
.mopheus-btn-primary { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); font-weight: 600; }
.mopheus-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
.mopheus-input {
  flex: 1; min-width: 260px; height: 32px; padding: 0 10px;
  color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base);
  border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px;
  font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace));
  font-size: 12px; outline: none;
}
.mopheus-input:focus { border-color: var(--dsw-alias-brand-primary); }
.mopheus-quick { margin-top: 14px; }
.mopheus-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.mopheus-chip {
  height: 26px; padding: 0 10px; border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer;
}
.mopheus-chip:hover:not(:disabled) { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.mopheus-chip:disabled { opacity: 0.5; cursor: default; }
.mopheus-note { margin: 12px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.mopheus-meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px 18px; margin-top: 14px; }
.mopheus-meta-item { min-width: 0; }
.mopheus-version { font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace)); font-size: 12px; }
.mopheus-latest { font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace)); font-size: 12px; font-weight: 600; color: var(--dsw-alias-state-warn-primary); }
.mopheus-arrow { color: var(--dsw-alias-label-secondary); }
.mopheus-meta-label { color: var(--dsw-alias-label-secondary); font-size: 11px; }
.mopheus-meta-value { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace)); font-size: 12px; }
.mopheus-result-meta { color: var(--dsw-alias-label-secondary); font-size: 11px; margin: 10px 0 0; font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace)); word-break: break-all; }
.mopheus-stream { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.mopheus-copy { height: 22px; padding: 0 8px; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; cursor: pointer; }
.mopheus-copy:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.mopheus-pre {
  margin: 6px 0 0; padding: 12px; max-height: 52vh; overflow: auto;
  background: var(--dsw-alias-bg-base); border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px;
  font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace));
  font-size: 11.5px; line-height: 1.5; white-space: pre-wrap; word-break: break-word;
}
.mopheus-btn:focus-visible, .mopheus-chip:focus-visible, .mopheus-select:focus-visible, .mopheus-input:focus-visible, .mopheus-copy:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
`

    function fallbackTranslate(key) {
      return EN[key] ?? key
    }

    function readStoredProfile() {
      try {
        return window.localStorage.getItem(STORAGE_KEY) ?? ''
      } catch {
        return ''
      }
    }

    function writeStoredProfile(value) {
      try {
        if (typeof value === 'string' && value !== '') window.localStorage.setItem(STORAGE_KEY, value)
        else window.localStorage.removeItem(STORAGE_KEY)
      } catch {
        // 隐私模式禁用 localStorage 时仍允许本次会话切换 profile。
      }
    }

    async function request(path, options = {}) {
      let response
      try {
        response = await fetch(API + path, {
          ...options,
          headers: {
            accept: 'application/json',
            ...(options.body === undefined ? {} : { 'content-type': 'application/json' }),
            ...(options.headers ?? {}),
          },
        })
      } catch {
        throw new Error('__http__')
      }
      const text = await response.text()
      if (text === '') return { ok: false, code: 'errHttp', error: `HTTP ${response.status}` }
      try {
        return JSON.parse(text)
      } catch {
        return { ok: false, code: 'errHttp', error: `HTTP ${response.status}` }
      }
    }

    /**
     * 优先用 Host 返回的稳定 code 查本地化文案；查不到时退回 Host 原文，
     * 这样新加的 code 至少还能把原因显示出来。
     */
    function errorText(payload, t) {
      const code = typeof payload?.code === 'string' ? payload.code : ''
      if (code !== '') {
        const key = 'err' + code.charAt(0).toUpperCase() + code.slice(1)
        const text = t(key)
        if (text !== key) return text
      }
      return typeof payload?.error === 'string' && payload.error !== '' ? payload.error : t('errHttp')
    }

    function Icon({ size = 18, active = false }) {
      const edge = typeof size === 'number' && size > 0 ? size : 18
      return h('svg', {
        width: edge,
        height: edge,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: active ? 2 : 1.6,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
        style: { display: 'block' },
      },
        h('path', { d: 'M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4Z' }),
        h('path', { d: 'M12 12V5.2M12 12l5.6 3.2M12 12l-5.6 3.2' }),
        h('circle', { cx: 12, cy: 2.8, r: 2.2, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 20, cy: 16.6, r: 2.2, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 4, cy: 16.6, r: 2.2, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 12, cy: 12, r: 2.2, fill: active ? 'currentColor' : 'none' }),
      )
    }

    function MetaItem({ label, value }) {
      return h('div', { className: 'mopheus-meta-item' },
        h('div', { className: 'mopheus-meta-label' }, label),
        h('div', { className: 'mopheus-meta-value', title: value }, value),
      )
    }

    function Stream({ label, text, tone, t }) {
      const [copied, setCopied] = React.useState(false)
      const copy = React.useCallback(() => {
        const done = () => {
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1500)
        }
        if (navigator.clipboard?.writeText === undefined) return
        navigator.clipboard.writeText(text).then(done, () => {})
      }, [text])
      return h('div', null,
        h('div', { className: 'mopheus-stream' },
          h('span', null, label),
          h('button', { type: 'button', className: 'mopheus-copy', onClick: copy }, copied ? t('copied') : t('copy')),
        ),
        h('pre', { className: tone === 'error' ? 'mopheus-pre mopheus-error' : 'mopheus-pre' }, text),
      )
    }

    function renderResult(result, t) {
      if (typeof result?.error === 'string' && result.error !== '') {
        return h('div', { role: 'alert' },
          h('p', { className: 'mopheus-error' }, errorText(result, t)),
          typeof result?.stdout === 'string' && result.stdout !== ''
            ? h(Stream, { label: t('stdout'), text: result.stdout, tone: 'normal', t })
            : null,
          typeof result?.stderr === 'string' && result.stderr !== ''
            ? h(Stream, { label: t('stderr'), text: result.stderr, tone: 'error', t })
            : null,
        )
      }

      const meta = []
      if (typeof result?.exitCode === 'number') meta.push(`${t('exit')}: ${result.exitCode}`)
      if (typeof result?.profile === 'string') meta.push(`--profile ${result.profile}`)
      if (Array.isArray(result?.args) && result.args.length > 0) meta.push(`mopheus ${result.args.join(' ')}`)

      const hasStdout = typeof result?.stdout === 'string' && result.stdout !== ''
      const hasStderr = typeof result?.stderr === 'string' && result.stderr !== ''

      return h('div', { role: 'status' },
        meta.length > 0
          ? h('div', { className: 'mopheus-result-meta' }, meta.join('  ·  '))
          : null,
        hasStdout ? h(Stream, { label: t('stdout'), text: result.stdout, tone: 'normal', t }) : null,
        hasStderr ? h(Stream, { label: t('stderr'), text: result.stderr, tone: 'error', t }) : null,
        hasStdout || hasStderr ? null : h('p', { className: 'mopheus-muted' }, t('noOutput')),
      )
    }

    function Panel(props) {
      const t = typeof props?.t === 'function' ? props.t : fallbackTranslate
      const [loading, setLoading] = React.useState(true)
      const [error, setError] = React.useState(null)
      const [profiles, setProfiles] = React.useState([])
      const [active, setActive] = React.useState(null)
      const [version, setVersion] = React.useState(null)
      const [binary, setBinary] = React.useState(null)
      const [profile, setProfile] = React.useState(readStoredProfile)
      const [command, setCommand] = React.useState('ticket list --limit 10')
      const [running, setRunning] = React.useState(false)
      const [result, setResult] = React.useState(null)
      const [upgrade, setUpgrade] = React.useState(null)
      const [upgradeError, setUpgradeError] = React.useState(null)
      const [checking, setChecking] = React.useState(false)
      const [confirming, setConfirming] = React.useState(false)
      const [upgrading, setUpgrading] = React.useState(false)
      const [upgradeRun, setUpgradeRun] = React.useState(null)

      const checkUpgrade = React.useCallback(async (force) => {
        setChecking(true)
        try {
          const data = await request('/upgrade' + (force === true ? '?refresh=1' : ''))
          if (data?.ok !== true) {
            setUpgrade(null)
            setUpgradeError(errorText(data, t))
            return
          }
          setUpgradeError(null)
          setUpgrade(data)
        } catch {
          setUpgrade(null)
          setUpgradeError(t('errHttp'))
        } finally {
          setChecking(false)
        }
      }, [t])

      const startUpgrade = React.useCallback(async () => {
        setConfirming(false)
        setUpgrading(true)
        setUpgradeRun(null)
        try {
          const data = await request('/upgrade/run', { method: 'POST', body: '{}' })
          setUpgradeRun(data)
          // 升级后重新读一次清单与本机版本，面板才不会继续显示旧版本。
          if (data?.ok === true) await checkUpgrade(true)
        } catch {
          setUpgradeRun({ ok: false, code: 'errHttp' })
        } finally {
          setUpgrading(false)
        }
      }, [checkUpgrade])

      // 打开面板即自动检测一次；失败不影响 profile 和命令功能。
      React.useEffect(() => {
        void checkUpgrade(false)
      }, [checkUpgrade])

      const load = React.useCallback(async () => {
        setLoading(true)
        setError(null)
        try {
          const data = await request('/state')
          if (data?.ok !== true) {
            setProfiles([])
            setError(errorText(data, t))
            return
          }
          const list = Array.isArray(data.profiles) ? data.profiles : []
          setProfiles(list)
          setActive(typeof data.active === 'string' ? data.active : null)
          setVersion(typeof data.version === 'string' ? data.version : null)
          setBinary(typeof data.binary === 'string' ? data.binary : null)
          setProfile((current) => {
            if (list.some((item) => item.name === current)) return current
            if (typeof data.active === 'string' && list.some((item) => item.name === data.active)) return data.active
            return list[0]?.name ?? ''
          })
        } catch {
          setProfiles([])
          setError(t('errHttp'))
        } finally {
          setLoading(false)
        }
      }, [t])

      React.useEffect(() => {
        void load()
      }, [load])

      React.useEffect(() => {
        writeStoredProfile(profile)
      }, [profile])

      const run = React.useCallback(async (text) => {
        const cmd = String(text ?? command).trim()
        if (cmd === '' || running || profile === '') return
        setRunning(true)
        setResult(null)
        try {
          const data = await request('/run', {
            method: 'POST',
            body: JSON.stringify({ profile, command: cmd }),
          })
          setResult(data)
        } catch {
          setResult({ ok: false, code: 'errHttp' })
        } finally {
          setRunning(false)
        }
      }, [command, profile, running])

      const selected = profiles.find((item) => item.name === profile) ?? null
      // 命令为空、没有可用 profile、或正在替换二进制时都不该发出请求。
      const canRun = running === false && upgrading === false && selected !== null && command.trim() !== ''

      return h('div', { className: 'mopheus-root' },
        h('style', null, CSS),
        h('div', { className: 'mopheus-head' },
          h('div', null,
            h('h1', { className: 'mopheus-title' }, t('title')),
            h('p', { className: 'mopheus-sub' }, t('subtitle')),
          ),
          h('div', { className: 'mopheus-head-actions' },
            h('button', {
              type: 'button',
              className: 'mopheus-btn',
              onClick: () => void load(),
              disabled: loading,
            }, loading ? t('loading') : t('refresh')),
          ),
        ),

        error !== null
          ? h('div', { className: 'mopheus-card', role: 'alert' },
              h('p', { className: 'mopheus-error' }, error),
              h('div', { className: 'mopheus-row', style: { marginTop: '12px' } },
                h('button', { type: 'button', className: 'mopheus-btn', onClick: () => void load() }, t('retry')),
              ),
            )
          : null,

        h('div', { className: 'mopheus-card' },
          h('div', { className: 'mopheus-row' },
            h('label', { className: 'mopheus-label', htmlFor: 'dsh-mopheus-profile' }, t('profile')),
            h('select', {
              id: 'dsh-mopheus-profile',
              className: 'mopheus-select',
              value: profile,
              // 运行中不让换 profile：否则在途响应会用旧 profile 的结果覆盖新选择。
              disabled: loading || running || profiles.length === 0,
              onChange: (event) => {
                setProfile(event.target.value)
                setResult(null)
              },
            }, profiles.map((item) => h('option', { key: item.name, value: item.name },
              item.name + (item.name === active ? ' · ' + t('cliActive') : '')))),
          ),
          profiles.length === 0 && loading === false && error === null
            ? h('p', { className: 'mopheus-muted' }, t('noProfiles'))
            : null,
          selected !== null && selected.hasToken === false
            ? h('p', { className: 'mopheus-warn' }, t('noToken'))
            : null,
          h('div', { className: 'mopheus-meta' },
            h(MetaItem, { label: t('server'), value: selected?.serverUrl ?? '—' }),
            h(MetaItem, { label: t('workspace'), value: selected?.workspaceId ?? '—' }),
            h(MetaItem, { label: t('binary'), value: binary ?? '—' }),
          ),
        ),

        h('div', { className: 'mopheus-card', 'aria-live': 'polite' },
          h('div', { className: 'mopheus-row' },
            h('span', { className: 'mopheus-label' }, t('cliVersion')),
            h('span', { className: 'mopheus-version' }, upgrade?.installed ?? version ?? '—'),
            upgrade?.updateAvailable === true
              ? h('span', { className: 'mopheus-arrow', 'aria-hidden': 'true' }, '→')
              : null,
            upgrade?.updateAvailable === true
              ? h('span', { className: 'mopheus-latest' }, upgrade.latest)
              : null,
            h('button', {
              type: 'button',
              className: 'mopheus-btn',
              onClick: () => void checkUpgrade(true),
              // 升级期间不去读版本：二进制正在被替换。
              disabled: checking || upgrading,
            }, checking ? t('checking') : t('checkUpdate')),
          ),
          upgradeError !== null
            ? h('p', { className: 'mopheus-error' }, upgradeError)
            : upgrade === null
              ? h('p', { className: 'mopheus-muted' }, t('checking'))
              : upgrade.updateAvailable === false
                ? h('p', { className: 'mopheus-muted' }, t('upToDate'))
                : upgrade.updateAvailable === null
                  ? h('p', { className: 'mopheus-muted' }, t('upgradeUnknown'))
                  : null,
          // 有新版时才出现升级按钮；确认一步是为了避免误点就替换本机二进制。
          upgrade?.updateAvailable === true && upgrading === false && confirming === false
            ? h('div', { className: 'mopheus-actions' },
                h('button', {
                  type: 'button',
                  className: 'mopheus-btn mopheus-btn-primary',
                  onClick: () => setConfirming(true),
                  disabled: checking,
                }, `${t('upgradeTo')} ${upgrade.latest}`),
                upgrade.releasedAt !== null && upgrade.releasedAt !== undefined
                  ? h('span', { className: 'mopheus-note', style: { margin: '0' } }, `${t('releasedAt')}: ${upgrade.releasedAt}`)
                  : null,
              )
            : null,
          // 重新检查后若已无新版，就不该还留着确认升级的提示。
          confirming && upgrade?.updateAvailable === true
            ? h('div', { className: 'mopheus-actions', role: 'alert' },
                h('span', { className: 'mopheus-warn', style: { margin: '0' } }, t('upgradeConfirm')),
                h('button', {
                  type: 'button',
                  className: 'mopheus-btn mopheus-btn-primary',
                  onClick: () => void startUpgrade(),
                }, t('upgradeConfirmYes')),
                h('button', {
                  type: 'button',
                  className: 'mopheus-btn',
                  onClick: () => setConfirming(false),
                }, t('cancel')),
              )
            : null,
          upgrading
            ? h('p', { className: 'mopheus-muted', role: 'status' }, t('upgrading'))
            : null,
          upgradeRun === null
            ? null
            : h('div', { role: upgradeRun.ok === true ? 'status' : 'alert' },
                h('p', { className: upgradeRun.ok === true ? 'mopheus-muted' : 'mopheus-error' },
                  upgradeRun.ok === true ? t('upgradeDone') : errorText(upgradeRun, t)),
                typeof upgradeRun.stdout === 'string' && upgradeRun.stdout !== ''
                  ? h(Stream, { label: t('stdout'), text: upgradeRun.stdout, tone: 'normal', t })
                  : null,
                typeof upgradeRun.stderr === 'string' && upgradeRun.stderr !== ''
                  ? h(Stream, { label: t('stderr'), text: upgradeRun.stderr, tone: 'error', t })
                  : null,
              ),
        ),

        h('div', { className: 'mopheus-card' },
          h('div', { className: 'mopheus-row' },
            h('label', { className: 'mopheus-label', htmlFor: 'dsh-mopheus-command' }, t('command')),
            h('input', {
              id: 'dsh-mopheus-command',
              className: 'mopheus-input',
              value: command,
              placeholder: t('placeholder'),
              spellCheck: false,
              autoComplete: 'off',
              disabled: running,
              onChange: (event) => setCommand(event.target.value),
              onKeyDown: (event) => {
                if (event.key === 'Enter' && event.nativeEvent?.isComposing !== true) {
                  event.preventDefault()
                  void run()
                }
              },
            }),
            h('button', {
              type: 'button',
              className: 'mopheus-btn',
              onClick: () => void run(),
              disabled: canRun === false,
            }, running ? t('running') : t('run')),
          ),
          h('div', { className: 'mopheus-quick' },
            h('div', { className: 'mopheus-label' }, t('quick')),
            h('div', { className: 'mopheus-chips' },
              QUICK.map((item) => h('button', {
                key: item.key,
                type: 'button',
                className: 'mopheus-chip',
                disabled: running || upgrading || selected === null,
                onClick: () => {
                  setCommand(item.command)
                  void run(item.command)
                },
              }, t(item.key))),
            ),
          ),
          h('p', { className: 'mopheus-note' }, t('note')),
        ),

        h('div', { className: 'mopheus-card', 'aria-live': 'polite' },
          h('div', { className: 'mopheus-label' }, t('output')),
          running
            ? h('p', { className: 'mopheus-muted' }, t('running'))
            : result === null
              ? h('p', { className: 'mopheus-muted' }, t('empty'))
              : renderResult(result, t),
        ),
      )
    }

    return {
      name: 'dsh-mopheus',
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          const disposers = [
            ctx.locale.register(NS, 'en', EN),
            ctx.locale.register(NS, 'zh', ZH),
          ]
          return () => {
            for (const dispose of disposers) dispose()
          }
        }, 'dsh-mopheus: locale')

        const t = ctx.locale.bind(NS)

        // 面板被选中时插件被停用，main 里就没有这个 key 了；先把选中项退回会话，
        // 否则中央列会停在没有渲染器的空面板上。
        ctx.effect(() => {
          const layout = ctx.get('layout')
          if (layout === undefined) return
          return () => {
            if (layout.panelInfo?.getSnapshot?.().activePanelId === PANEL_ID) layout.selectPanel(null)
          }
        }, 'dsh-mopheus: panel teardown')

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({ t }),
        }, Panel))

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 15,
          label: () => t('title'),
          locale: NS,
        }, Icon))
      },
    }
  },
})
