/**
 * 浏览器半边：左侧栏的 Mopheus 图标 + 多标签中央面板（概览 / 控制台）。
 *
 * - 左侧栏入口注册在 `sidebar.panellist`，中央面板注册在 `main`；两者的 id/key
 *   相同，宿主会把点击图标的动作接到该面板上。
 * - 视觉与密度对齐 DeepSeek Harness 桌面端（参考 dsh-context 概览页）：
 *   13px 正文、12px 辅助与控件、20px 标题/KPI 主数字，全部信息以独立卡片网格呈现。
 * - 样式严格使用宿主 `--dsw-*` 主题变量，自适应明暗主题。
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
      tabOverview: 'Overview',
      tabConsole: 'Console',
      profile: 'Profile',
      cliActive: 'CLI active',
      refresh: 'Refresh',
      loading: 'Loading…',
      retry: 'Retry',
      noProfiles: 'No mopheus profiles found. Check that the mopheus CLI is installed and signed in.',
      noToken: 'This profile has no token.',
      server: 'Server',
      workspace: 'Default workspace',
      binary: 'Binary',
      scopeWorkspace: 'Workspace',
      allWorkspaces: 'All workspaces',
      tokenScope: 'Token basis',
      tokenWithCache: 'With cache',
      tokenDirectOnly: 'Input + Output',
      kpiWorkspaces: 'Workspaces',
      kpiWorkspacesSub: 'Accessible in profile',
      kpiAgents: 'Agents',
      kpiAgentsSub: 'Configured assistants',
      kpiSkills: 'Skills',
      kpiSkillsSub: 'Available skills',
      kpiScheduleJobs: 'Scheduled jobs',
      kpiActiveOfTotal: 'active / total',
      kpiOtherJobs: 'other',
      partialWarning: 'Some workspace metrics failed to load and were skipped.',
      overviewLoading: 'Aggregating workspace telemetry…',
      overviewEmpty: 'No workspaces available under this profile.',
      tokenChartTitle: 'Token consumption by model',
      tokenChartSub: 'Today, 7d, and 30d stacked by model',
      win1d: 'Today',
      win7d: '7d',
      win30d: '30d',
      otherModels: 'Other',
      noTokenData: 'No token consumption in this window.',
      modelBreakdown: 'Breakdown',
      heatmapTitle: '90-day call heatmap',
      heatmapMetricCalls: 'Calls',
      heatmapMetricTokens: 'Tokens',
      heatmapSummary: '90d',
      heatmapActiveDays: 'active days',
      daysUnit: 'd',
      monthNames: 'Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec',
      heatmapCallsUnit: 'calls',
      heatmapSuccess: 'ok',
      heatmapFailed: 'failed',
      heatmapLess: 'Less',
      heatmapMore: 'More',
      heatmapHint: 'Hover or focus a day cell to inspect calls and tokens.',
      leaderboardTitle: 'User leaderboard',
      leaderboardEmpty: 'No user activity recorded in this window.',
      colTokens: 'Tokens',
      colCalls: 'Calls',
      colSuccessRate: 'Success',
      colDuration: 'Duration',
      tokenSplitDirect: 'In/Out',
      tokenSplitCache: 'Cache',
      sortDesc: '↓',
      sortAsc: '↑',
      running: 'Running…',
      run: 'Run',
      command: 'Command',
      placeholder: 'e.g. ticket list --limit 10',
      output: 'Output',
      empty: 'Enter a mopheus subcommand and press Run. The selected profile is applied automatically.',
      quick: 'Quick queries',
      cliVersion: 'CLI',
      checkUpdate: 'Check updates',
      checking: 'Checking…',
      releasedAt: 'Released',
      upgradeTo: 'Upgrade to',
      upgradeConfirm: 'This downloads the new release and replaces the mopheus executable on this machine.',
      upgradeConfirmYes: 'Confirm upgrade',
      cancel: 'Cancel',
      upgrading: 'Upgrading…',
      upgradeDone: 'Upgrade finished.',
      upgradeFailed: 'The upgrade failed.',
      upToDate: 'Up to date',
      upgradeUnknown: 'Cannot compare versions',
      exit: 'Exit code',
      stdout: 'stdout',
      stderr: 'stderr',
      noOutput: 'The command returned no output.',
      note: 'Commands run with --profile <selected> and can change Mopheus resources.',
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
      weekdaysMon: 'M',
      weekdaysWed: 'W',
      weekdaysFri: 'F',
      errBinaryMissing: 'The mopheus executable was not found. Set config.binary or MORPHEUS_BIN, or install the CLI.',
      errTimeout: 'The command timed out. Raise timeoutMs (or upgradeTimeoutMs for an upgrade) in the plugin configuration if it is expected to be slow.',
      errSpawnFailed: 'The command could not be started.',
      errStateFailed: 'Could not read the profile list.',
      errBadProfileList: 'The CLI returned an unreadable profile list.',
      errOverviewFailed: 'Could not load environment overview for this profile.',
      errBadWorkspaceList: 'The CLI returned an unreadable workspace list.',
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
      tabOverview: '概览',
      tabConsole: '控制台',
      profile: 'Profile',
      cliActive: 'CLI 当前',
      refresh: '刷新',
      loading: '加载中…',
      retry: '重试',
      noProfiles: '没有找到 mopheus profile。请确认 mopheus CLI 已安装并登录。',
      noToken: '该 profile 没有 token。',
      server: '服务端',
      workspace: '默认工作区',
      binary: '可执行文件',
      scopeWorkspace: '工作区',
      allWorkspaces: '全部工作区',
      tokenScope: 'Token 口径',
      tokenWithCache: '含缓存',
      tokenDirectOnly: '仅输入输出',
      kpiWorkspaces: '工作区',
      kpiWorkspacesSub: '当前 Profile 可访问',
      kpiAgents: '智能体',
      kpiAgentsSub: '已配置智能体',
      kpiSkills: '技能',
      kpiSkillsSub: '已注册技能',
      kpiScheduleJobs: '定时任务',
      kpiActiveOfTotal: '启用 / 总数',
      kpiOtherJobs: '项非定时',
      partialWarning: '部分工作区统计读取失败，已展示其余已成功获取的数据。',
      overviewLoading: '正在聚合该 Profile 下工作区数据…',
      overviewEmpty: '当前 Profile 下暂无可用工作区。',
      tokenChartTitle: '模型 Token 消耗',
      tokenChartSub: '当天、近 7 天、近 30 天累计构成',
      win1d: '当天',
      win7d: '7 天',
      win30d: '30 天',
      otherModels: '其他',
      noTokenData: '该窗口暂无 Token 消耗记录。',
      modelBreakdown: '构成明细',
      heatmapTitle: '近 90 天调用热力图',
      heatmapMetricCalls: '调用次数',
      heatmapMetricTokens: 'Token',
      heatmapSummary: '90 天',
      heatmapActiveDays: '活跃',
      daysUnit: '天',
      monthNames: '1月,2月,3月,4月,5月,6月,7月,8月,9月,10月,11月,12月',
      heatmapCallsUnit: '次',
      heatmapSuccess: '成功',
      heatmapFailed: '失败',
      heatmapLess: '低',
      heatmapMore: '高',
      heatmapHint: '悬停或聚焦任意日期格子查看当日调用与 Token 明细。',
      leaderboardTitle: '使用者排行',
      leaderboardEmpty: '该时间窗口内暂无使用者调用记录。',
      colTokens: 'Token',
      colCalls: '调用次数',
      colSuccessRate: '成功率',
      colDuration: '耗时',
      tokenSplitDirect: '输入/输出',
      tokenSplitCache: '缓存',
      sortDesc: '↓',
      sortAsc: '↑',
      running: '执行中…',
      run: '运行',
      command: '命令',
      placeholder: '例如 ticket list --limit 10',
      output: '输出',
      empty: '输入 mopheus 子命令后点击运行，所选 profile 会自动带上。',
      quick: '快捷查询',
      cliVersion: 'CLI',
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
      upToDate: '已是最新',
      upgradeUnknown: '无法比较版本',
      exit: '退出码',
      stdout: '标准输出',
      stderr: '标准错误',
      noOutput: '命令没有返回输出。',
      note: '命令以 --profile <所选> 执行，可能修改 Mopheus 资源。',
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
      weekdaysMon: '一',
      weekdaysWed: '三',
      weekdaysFri: '五',
      errBinaryMissing: '找不到 mopheus 可执行文件。请配置 config.binary 或 MORPHEUS_BIN，或安装 CLI。',
      errTimeout: '命令超时。若该命令本来就慢，请在插件配置里调大 timeoutMs（升级则是 upgradeTimeoutMs）。',
      errSpawnFailed: '命令无法启动。',
      errStateFailed: '读取 profile 列表失败。',
      errBadProfileList: 'CLI 返回的 profile 列表无法解析。',
      errOverviewFailed: '读取该 profile 的环境概览失败。',
      errBadWorkspaceList: 'CLI 返回的工作区列表无法解析。',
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

    const MODEL_COLORS = [
      'var(--dsw-alias-brand-primary)',
      'hsl(168 58% 42%)',
      'hsl(34 84% 52%)',
      'hsl(262 56% 58%)',
      'hsl(345 68% 55%)',
      'hsl(198 66% 48%)',
    ]
    const OTHER_MODEL_COLOR = 'var(--dsw-alias-label-secondary)'

    const CSS = `
.mopheus-root {
  box-sizing: border-box;
  height: 100%;
  overflow-y: auto;
  scrollbar-gutter: stable;
  padding: calc(20px + var(--dsh-frame-top-clearance, 0px)) 18px 28px;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
  font-size: 13px;
  line-height: 1.45;
}
.mopheus-shell {
  max-width: 1220px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.mopheus-pagehead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding-bottom: 6px;
}
.mopheus-head-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.mopheus-title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
  letter-spacing: -0.01em;
}
.mopheus-tabs {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l2);
}
.mopheus-tab {
  height: 26px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: color 120ms ease, background-color 120ms ease;
}
.mopheus-tab:hover {
  color: var(--dsw-alias-label-primary);
}
.mopheus-tab[aria-selected="true"] {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
}
.mopheus-headctl {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-left: auto;
}
.mopheus-pill-select {
  height: 28px;
  max-width: 240px;
  padding: 0 10px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  outline: none;
  cursor: pointer;
}
.mopheus-pill-select:focus {
  border-color: var(--dsw-alias-brand-primary);
}
.mopheus-btn {
  height: 28px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.mopheus-btn:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-overlay));
  border-color: var(--dsw-alias-label-secondary);
}
.mopheus-btn:disabled {
  opacity: 0.5;
  cursor: default;
}
.mopheus-btn-primary {
  border-color: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-brand-primary);
  font-weight: 600;
}
.mopheus-meta-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.mopheus-pill-info {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l1);
  font-size: 12px;
  line-height: 18px;
}
.mopheus-pill-label {
  color: var(--dsw-alias-label-secondary);
  flex: none;
}
.mopheus-pill-val {
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-mono, var(--dsw-font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace));
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 320px;
}
.mopheus-card {
  box-sizing: border-box;
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 12px;
  padding: 12px 14px;
  min-width: 0;
}
.mopheus-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-bottom: 8px;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.mopheus-card-title {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--dsw-alias-label-primary);
}
.mopheus-card-sub {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 400;
}
.mopheus-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1);
}
.mopheus-seg-btn {
  height: 22px;
  padding: 0 9px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}
.mopheus-seg-btn[aria-pressed="true"] {
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
}
.mopheus-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}
@media (max-width: 820px) {
  .mopheus-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 480px) {
  .mopheus-kpi-grid {
    grid-template-columns: 1fr;
  }
}
.mopheus-kpi-card {
  box-sizing: border-box;
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 12px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.mopheus-kpi-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 600;
}
.mopheus-kpi-value {
  font-size: 22px;
  font-weight: 600;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-primary);
}
.mopheus-kpi-sub {
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mopheus-viz-grid {
  display: grid;
  grid-template-columns: minmax(280px, 5fr) minmax(340px, 7fr);
  gap: 10px;
  align-items: stretch;
}
@media (max-width: 920px) {
  .mopheus-viz-grid {
    grid-template-columns: 1fr;
  }
}
.mopheus-card-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.mopheus-bars-stage {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  align-items: end;
  padding: 6px 4px 2px;
}
.mopheus-bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  border-radius: 8px;
  padding: 6px 4px;
  border: 1px solid transparent;
  background: transparent;
  color: inherit;
  font: inherit;
}
.mopheus-bar-col:hover,
.mopheus-bar-col[aria-pressed="true"] {
  background: var(--dsw-alias-bg-layer-2);
  border-color: var(--dsw-alias-border-l2);
}
.mopheus-bar-total {
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  font-family: var(--dsw-font-mono, var(--dsw-font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace));
}
.mopheus-bar-track {
  width: 100%;
  max-width: 56px;
  height: 120px;
  display: flex;
  flex-direction: column-reverse;
  justify-content: flex-start;
  border-radius: 6px;
  overflow: hidden;
  background: var(--dsw-alias-bg-base);
  border: 1px solid var(--dsw-alias-border-l1);
}
.mopheus-bar-seg {
  width: 100%;
}
.mopheus-bar-label {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
  font-weight: 500;
}
.mopheus-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
}
.mopheus-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
.mopheus-swatch {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  flex: none;
}
.mopheus-inspector {
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1);
  font-size: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mopheus-breakdown-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12px;
}
.mopheus-heatmap-scroll {
  overflow-x: auto;
  padding-bottom: 2px;
}
.mopheus-heatmap-wrap {
  display: inline-flex;
  gap: 6px;
  align-items: flex-end;
}
.mopheus-heatmap-days {
  display: grid;
  grid-template-rows: repeat(7, 13px);
  gap: 3px;
  padding-bottom: 1px;
}
.mopheus-heatmap-daylabel {
  height: 13px;
  line-height: 13px;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.mopheus-heatmap-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mopheus-heatmap-months {
  display: grid;
  gap: 3px;
  min-height: 16px;
}
.mopheus-heatmap-month {
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
}
.mopheus-heatmap-grid {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(7, 13px);
  gap: 3px;
}
.mopheus-cell {
  width: 13px;
  height: 13px;
  padding: 0;
  border-radius: 3px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-2);
  cursor: pointer;
}
.mopheus-cell[data-level="1"] {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 26%, var(--dsw-alias-bg-layer-2));
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, var(--dsw-alias-border-l1));
}
.mopheus-cell[data-level="2"] {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 50%, var(--dsw-alias-bg-layer-2));
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 58%, var(--dsw-alias-border-l1));
}
.mopheus-cell[data-level="3"] {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 76%, var(--dsw-alias-bg-layer-2));
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 82%, var(--dsw-alias-border-l1));
}
.mopheus-cell[data-level="4"] {
  background: var(--dsw-alias-brand-primary);
  border-color: var(--dsw-alias-brand-primary);
}
.mopheus-cell[data-selected="true"] {
  outline: 2px solid var(--dsw-alias-label-primary);
  outline-offset: 1px;
}
.mopheus-cell-pad {
  width: 13px;
  height: 13px;
}
.mopheus-heatmap-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.mopheus-scale {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.mopheus-user-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.mopheus-user-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(248px, 1fr));
  gap: 10px;
}
.mopheus-user-card {
  box-sizing: border-box;
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.mopheus-user-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.mopheus-user-id {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.mopheus-rank {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 20px;
  padding: 0 5px;
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  flex: none;
}
.mopheus-rank-top {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, var(--dsw-alias-border-l1));
  color: var(--dsw-alias-brand-primary);
}
.mopheus-user-name {
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mopheus-user-tokens {
  font-size: 13px;
  font-weight: 600;
  flex: none;
}
.mopheus-token-bar-bg {
  height: 4px;
  width: 100%;
  border-radius: 999px;
  background: var(--dsw-alias-bg-base);
  overflow: hidden;
}
.mopheus-token-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary);
}
.mopheus-user-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.mopheus-mini-stat {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.mopheus-mini-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}
.mopheus-mini-value {
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.mopheus-user-split {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 6px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.mopheus-num {
  font-family: var(--dsw-font-mono, var(--dsw-font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace));
  font-variant-numeric: tabular-nums;
}
.mopheus-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.mopheus-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 500;
}
.mopheus-muted {
  color: var(--dsw-alias-label-secondary);
  margin: 0;
  font-size: 12px;
}
.mopheus-warn {
  color: var(--dsw-alias-state-warn-primary);
  margin: 0;
  font-size: 12px;
}
.mopheus-error {
  color: var(--dsw-alias-state-error-primary);
  margin: 0;
  font-size: 12px;
}
.mopheus-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 10px;
}
.mopheus-input {
  flex: 1;
  min-width: 240px;
  height: 32px;
  padding: 0 10px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace));
  font-size: 12px;
  outline: none;
}
.mopheus-input:focus {
  border-color: var(--dsw-alias-brand-primary);
}
.mopheus-quick {
  margin-top: 12px;
}
.mopheus-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}
.mopheus-chip {
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.mopheus-chip:hover:not(:disabled) {
  color: var(--dsw-alias-label-primary);
  border-color: var(--dsw-alias-border-l2);
}
.mopheus-chip:disabled {
  opacity: 0.5;
  cursor: default;
}
.mopheus-note {
  margin: 10px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
}
.mopheus-version {
  font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace));
  font-size: 12px;
}
.mopheus-latest {
  font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace));
  font-size: 12px;
  font-weight: 600;
  color: var(--dsw-alias-state-warn-primary);
}
.mopheus-arrow {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}
.mopheus-result-meta {
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  margin: 8px 0 0;
  font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace));
  word-break: break-all;
}
.mopheus-stream {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
}
.mopheus-copy {
  height: 22px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.mopheus-copy:hover {
  color: var(--dsw-alias-label-primary);
  border-color: var(--dsw-alias-border-l2);
}
.mopheus-pre {
  margin: 6px 0 0;
  padding: 10px 12px;
  max-height: 48vh;
  overflow: auto;
  background: var(--dsw-alias-bg-base);
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace));
  font-size: 11.5px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}
.mopheus-btn:focus-visible,
.mopheus-chip:focus-visible,
.mopheus-pill-select:focus-visible,
.mopheus-input:focus-visible,
.mopheus-copy:focus-visible,
.mopheus-tab:focus-visible,
.mopheus-seg-btn:focus-visible,
.mopheus-bar-col:focus-visible,
.mopheus-cell:focus-visible {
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

    function formatCompact(value) {
      const n = Number(value) || 0
      if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`
      if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`
      if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`
      return n.toLocaleString()
    }

    function formatDuration(ms) {
      const total = Math.max(0, Math.round(Number(ms) || 0))
      if (total < 1000) return `${total}ms`
      if (total < 60_000) return `${(total / 1000).toFixed(1)}s`
      if (total < 3_600_000) {
        const mins = Math.floor(total / 60_000)
        const secs = Math.round((total % 60_000) / 1000)
        return `${mins}m ${secs}s`
      }
      return `${(total / 3_600_000).toFixed(1)}h`
    }

    function tokenTotal(entry, includeCache) {
      if (!entry) return 0
      const base = (entry.input ?? 0) + (entry.output ?? 0)
      return includeCache ? base + (entry.cacheRead ?? 0) + (entry.cacheWrite ?? 0) : base
    }

    function parseIsoDate(text) {
      const [y, m, d] = String(text).split('-').map(Number)
      return new Date(y, (m || 1) - 1, d || 1)
    }

    function formatIsoDate(date) {
      const y = date.getFullYear()
      const m = String(date.getMonth() + 1).padStart(2, '0')
      const d = String(date.getDate()).padStart(2, '0')
      return `${y}-${m}-${d}`
    }

    function aggregateOverview(overview, workspaceFilter, includeCache, userWindow, t) {
      const allWorkspaces = Array.isArray(overview?.workspaces) ? overview.workspaces : []
      const targetWorkspaces = workspaceFilter === '__all__'
        ? allWorkspaces
        : allWorkspaces.filter((item) => item.id === workspaceFilter)

      const kpi = {
        workspaceCount: targetWorkspaces.length,
        agentCount: 0,
        skillCount: 0,
        scheduleJobCount: 0,
        activeScheduleJobCount: 0,
        otherJobCount: 0,
        partial: false,
      }
      for (const ws of targetWorkspaces) {
        kpi.agentCount += ws.agentCount ?? 0
        kpi.skillCount += ws.skillCount ?? 0
        kpi.scheduleJobCount += ws.scheduleJobCount ?? 0
        kpi.activeScheduleJobCount += ws.activeScheduleJobCount ?? 0
        kpi.otherJobCount += ws.otherJobCount ?? 0
        if (ws.partial === true) kpi.partial = true
      }

      const byWs = overview?.byWorkspace ?? {}
      const windowKeys = ['1d', '7d', '30d']
      const windowLabels = { '1d': t('win1d'), '7d': t('win7d'), '30d': t('win30d') }
      const rawWindowModels = { '1d': new Map(), '7d': new Map(), '30d': new Map() }

      for (const ws of targetWorkspaces) {
        const slice = byWs[ws.id]
        if (!slice) continue
        for (const winKey of windowKeys) {
          const modelMap = slice.models?.[winKey] ?? {}
          for (const [modelName, stats] of Object.entries(modelMap)) {
            const acc = rawWindowModels[winKey].get(modelName) ?? { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
            acc.input += stats.input ?? 0
            acc.output += stats.output ?? 0
            acc.cacheRead += stats.cacheRead ?? 0
            acc.cacheWrite += stats.cacheWrite ?? 0
            rawWindowModels[winKey].set(modelName, acc)
          }
        }
      }

      // 以 30 天内消耗排序选出主模型，超出 6 个归入「其他」以保持图例清晰。
      const modelTotals30d = new Map()
      for (const winKey of windowKeys) {
        for (const [modelName, stats] of rawWindowModels[winKey].entries()) {
          const val = tokenTotal(stats, includeCache)
          if (winKey === '30d' || !modelTotals30d.has(modelName)) {
            modelTotals30d.set(modelName, Math.max(modelTotals30d.get(modelName) ?? 0, val))
          }
        }
      }
      const sortedModels = [...modelTotals30d.entries()]
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1])
        .map(([name]) => name)

      const topModels = sortedModels.slice(0, MODEL_COLORS.length)
      const hasOther = sortedModels.length > MODEL_COLORS.length
      const otherName = t('otherModels')
      const legend = topModels.map((name, idx) => ({ name, color: MODEL_COLORS[idx] }))
      if (hasOther) legend.push({ name: otherName, color: OTHER_MODEL_COLOR })
      const colorByName = new Map(legend.map((item) => [item.name, item.color]))

      const bars = windowKeys.map((winKey) => {
        const grouped = new Map()
        for (const [modelName, stats] of rawWindowModels[winKey].entries()) {
          const bucketName = topModels.includes(modelName) ? modelName : otherName
          const tokens = tokenTotal(stats, includeCache)
          if (tokens <= 0) continue
          const prev = grouped.get(bucketName) ?? { name: bucketName, tokens: 0, inputOutput: 0, cache: 0 }
          prev.tokens += tokens
          prev.inputOutput += (stats.input ?? 0) + (stats.output ?? 0)
          prev.cache += (stats.cacheRead ?? 0) + (stats.cacheWrite ?? 0)
          grouped.set(bucketName, prev)
        }
        const total = [...grouped.values()].reduce((sum, item) => sum + item.tokens, 0)
        const segments = legend
          .map((item) => {
            const found = grouped.get(item.name)
            if (!found) return null
            return {
              ...found,
              color: colorByName.get(item.name),
              pct: total > 0 ? (found.tokens / total) * 100 : 0,
            }
          })
          .filter(Boolean)
        return { key: winKey, label: windowLabels[winKey], total, segments }
      })
      const maxBarTotal = Math.max(1, ...bars.map((b) => b.total))

      const dailyMap = new Map()
      for (const ws of targetWorkspaces) {
        const rows = byWs[ws.id]?.daily ?? []
        for (const row of rows) {
          const prev = dailyMap.get(row.date) ?? {
            date: row.date, input: 0, output: 0, cacheRead: 0, cacheWrite: 0,
            calls: 0, completed: 0, failed: 0, durationMs: 0,
          }
          prev.input += row.input ?? 0
          prev.output += row.output ?? 0
          prev.cacheRead += row.cacheRead ?? 0
          prev.cacheWrite += row.cacheWrite ?? 0
          prev.calls += row.calls ?? 0
          prev.completed += row.completed ?? 0
          prev.failed += row.failed ?? 0
          prev.durationMs += row.durationMs ?? 0
          dailyMap.set(row.date, prev)
        }
      }

      const endDate = overview?.windows?.today ? parseIsoDate(overview.windows.today) : new Date()
      const startDate = overview?.windows?.from90d
        ? parseIsoDate(overview.windows.from90d)
        : new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() - 89)
      const leadPads = (startDate.getDay() + 6) % 7
      const cells = []
      for (let i = 0; i < leadPads; i += 1) cells.push({ pad: true, key: `pad-${i}` })
      const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())
      let totalCalls90d = 0
      let totalTokens90d = 0
      let activeDays90d = 0
      while (cursor <= endDate) {
        const iso = formatIsoDate(cursor)
        const rec = dailyMap.get(iso) ?? {
          date: iso, input: 0, output: 0, cacheRead: 0, cacheWrite: 0,
          calls: 0, completed: 0, failed: 0, durationMs: 0,
        }
        const tokens = tokenTotal(rec, includeCache)
        totalCalls90d += rec.calls
        totalTokens90d += tokens
        if (rec.calls > 0 || tokens > 0) activeDays90d += 1
        cells.push({ pad: false, key: iso, ...rec, tokens, month: cursor.getMonth() + 1, dayOfMonth: cursor.getDate() })
        cursor.setDate(cursor.getDate() + 1)
      }

      const userMap = new Map()
      for (const ws of targetWorkspaces) {
        const rows = byWs[ws.id]?.users?.[userWindow] ?? []
        for (const row of rows) {
          const mapKey = row.userId || row.userName
          const prev = userMap.get(mapKey) ?? {
            userId: row.userId,
            userName: row.userName,
            input: 0,
            output: 0,
            cacheRead: 0,
            cacheWrite: 0,
            calls: 0,
            completed: 0,
            failed: 0,
            durationMs: 0,
          }
          prev.input += row.input ?? 0
          prev.output += row.output ?? 0
          prev.cacheRead += row.cacheRead ?? 0
          prev.cacheWrite += row.cacheWrite ?? 0
          prev.calls += row.calls ?? 0
          prev.completed += row.completed ?? 0
          prev.failed += row.failed ?? 0
          prev.durationMs += row.durationMs ?? 0
          userMap.set(mapKey, prev)
        }
      }
      const users = [...userMap.values()].map((item) => {
        const tokens = tokenTotal(item, includeCache)
        const finished = item.completed + item.failed
        return {
          ...item,
          tokens,
          inputOutput: item.input + item.output,
          cache: item.cacheRead + item.cacheWrite,
          successRate: finished > 0 ? item.completed / finished : null,
        }
      })

      return {
        kpi,
        bars,
        maxBarTotal,
        legend,
        heatmap: { cells, totalCalls90d, totalTokens90d, activeDays90d },
        users,
      }
    }

    function heatmapLevel(value, maxValue) {
      if (value <= 0 || maxValue <= 0) return 0
      const ratio = value / maxValue
      if (ratio <= 0.25) return 1
      if (ratio <= 0.5) return 2
      if (ratio <= 0.75) return 3
      return 4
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

    function InfoPill({ label, value }) {
      return h('div', { className: 'mopheus-pill-info' },
        h('span', { className: 'mopheus-pill-label' }, label),
        h('span', { className: 'mopheus-pill-val', title: value }, value),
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

    function OverviewTab({
      overview, overviewLoading, overviewError, onRetry,
      workspaceFilter, includeCache,
      heatmapMetric, setHeatmapMetric,
      userWindow, setUserWindow,
      t,
    }) {
      const [selectedBarKey, setSelectedBarKey] = React.useState('30d')
      const [inspectedDay, setInspectedDay] = React.useState(null)
      const [sortKey, setSortKey] = React.useState('tokens')
      const [sortDir, setSortDir] = React.useState('desc')

      if (overviewError !== null) {
        return h('div', { className: 'mopheus-card', role: 'alert' },
          h('p', { className: 'mopheus-error' }, overviewError),
          h('div', { className: 'mopheus-actions' },
            h('button', { type: 'button', className: 'mopheus-btn', onClick: onRetry }, t('retry')),
          ),
        )
      }

      if (overviewLoading && overview === null) {
        return h('div', { className: 'mopheus-card' },
          h('p', { className: 'mopheus-muted' }, t('overviewLoading')),
        )
      }

      if (overview === null || !Array.isArray(overview.workspaces) || overview.workspaces.length === 0) {
        return h('div', { className: 'mopheus-card' },
          h('p', { className: 'mopheus-muted' }, t('overviewEmpty')),
        )
      }

      const data = aggregateOverview(overview, workspaceFilter, includeCache, userWindow, t)
      const activeBar = data.bars.find((b) => b.key === selectedBarKey) ?? data.bars[2]
      const maxHeatVal = Math.max(
        0,
        ...data.heatmap.cells.filter((c) => !c.pad).map((c) => (heatmapMetric === 'calls' ? c.calls : c.tokens)),
      )

      const weekCount = Math.ceil(data.heatmap.cells.length / 7)
      const monthNames = String(t('monthNames')).split(',')
      const monthColumns = []
      let lastMonth = null
      for (let col = 0; col < weekCount; col += 1) {
        const colCells = data.heatmap.cells.slice(col * 7, col * 7 + 7).filter((c) => !c.pad)
        const firstNewMonth = colCells.find((c) => c.dayOfMonth <= 7 && c.month !== lastMonth) ?? (col === 0 ? colCells[0] : null)
        if (firstNewMonth && firstNewMonth.month !== lastMonth) {
          lastMonth = firstNewMonth.month
          monthColumns.push(monthNames[firstNewMonth.month - 1] ?? `${firstNewMonth.month}`)
        } else {
          monthColumns.push('')
        }
      }

      const toggleSort = (key) => {
        if (sortKey === key) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
        else {
          setSortKey(key)
          setSortDir('desc')
        }
      }

      const sortedUsers = [...data.users].sort((a, b) => {
        const av = a[sortKey] ?? -1
        const bv = b[sortKey] ?? -1
        return sortDir === 'desc' ? bv - av : av - bv
      })
      const maxUserTokens = Math.max(1, ...sortedUsers.map((u) => u.tokens))

      const activeDay = inspectedDay === null
        ? null
        : data.heatmap.cells.find((c) => !c.pad && c.key === inspectedDay) ?? null

      return h('div', { className: 'mopheus-shell', style: { margin: 0 } },
        data.kpi.partial
          ? h('div', { className: 'mopheus-card', role: 'status' },
              h('p', { className: 'mopheus-warn' }, t('partialWarning')),
            )
          : null,

        h('div', { className: 'mopheus-kpi-grid' },
          h('div', { className: 'mopheus-kpi-card' },
            h('div', { className: 'mopheus-kpi-label' }, t('kpiWorkspaces')),
            h('div', { className: 'mopheus-kpi-value' }, data.kpi.workspaceCount.toLocaleString()),
            h('div', { className: 'mopheus-kpi-sub' }, t('kpiWorkspacesSub')),
          ),
          h('div', { className: 'mopheus-kpi-card' },
            h('div', { className: 'mopheus-kpi-label' }, t('kpiAgents')),
            h('div', { className: 'mopheus-kpi-value' }, data.kpi.agentCount.toLocaleString()),
            h('div', { className: 'mopheus-kpi-sub' }, t('kpiAgentsSub')),
          ),
          h('div', { className: 'mopheus-kpi-card' },
            h('div', { className: 'mopheus-kpi-label' }, t('kpiSkills')),
            h('div', { className: 'mopheus-kpi-value' }, data.kpi.skillCount.toLocaleString()),
            h('div', { className: 'mopheus-kpi-sub' }, t('kpiSkillsSub')),
          ),
          h('div', { className: 'mopheus-kpi-card' },
            h('div', { className: 'mopheus-kpi-label' }, t('kpiScheduleJobs')),
            h('div', { className: 'mopheus-kpi-value' }, data.kpi.scheduleJobCount.toLocaleString()),
            h('div', { className: 'mopheus-kpi-sub' },
              `${data.kpi.activeScheduleJobCount} / ${data.kpi.scheduleJobCount} ${t('kpiActiveOfTotal')}`
              + (data.kpi.otherJobCount > 0 ? ` · +${data.kpi.otherJobCount} ${t('kpiOtherJobs')}` : ''),
            ),
          ),
        ),

        h('div', { className: 'mopheus-viz-grid' },
          h('section', { className: 'mopheus-card' },
            h('div', { className: 'mopheus-card-head' },
              h('h2', { className: 'mopheus-card-title' }, t('tokenChartTitle')),
              h('span', { className: 'mopheus-card-sub' }, t('tokenChartSub')),
            ),
            h('div', { className: 'mopheus-card-body' },
              h('div', { className: 'mopheus-bars-stage' },
                data.bars.map((bar) => {
                  const trackHeight = bar.total > 0
                    ? Math.max(8, Math.round((bar.total / data.maxBarTotal) * 116))
                    : 0
                  return h('button', {
                    key: bar.key,
                    type: 'button',
                    className: 'mopheus-bar-col',
                    'aria-pressed': activeBar?.key === bar.key,
                    onClick: () => setSelectedBarKey(bar.key),
                    onMouseEnter: () => setSelectedBarKey(bar.key),
                    title: `${bar.label}: ${bar.total.toLocaleString()}`,
                  },
                    h('span', { className: 'mopheus-bar-total' }, formatCompact(bar.total)),
                    h('div', { className: 'mopheus-bar-track' },
                      bar.segments.map((seg) => h('div', {
                        key: seg.name,
                        className: 'mopheus-bar-seg',
                        style: {
                          height: `${Math.max(3, Math.round((seg.tokens / Math.max(1, bar.total)) * trackHeight))}px`,
                          background: seg.color,
                        },
                        title: `${seg.name}: ${seg.tokens.toLocaleString()} (${seg.pct.toFixed(1)}%)`,
                      })),
                    ),
                    h('span', { className: 'mopheus-bar-label' }, bar.label),
                  )
                }),
              ),
              data.legend.length > 0
                ? h('div', { className: 'mopheus-legend' },
                    data.legend.map((item) => h('div', { key: item.name, className: 'mopheus-legend-item' },
                      h('span', { className: 'mopheus-swatch', style: { background: item.color } }),
                      h('span', null, item.name),
                    )),
                  )
                : null,
              h('div', { className: 'mopheus-inspector' },
                h('strong', null, `${activeBar.label} · ${t('modelBreakdown')}：${activeBar.total.toLocaleString()}`),
                activeBar.segments.length === 0
                  ? h('span', { className: 'mopheus-muted' }, t('noTokenData'))
                  : activeBar.segments.map((seg) => h('div', { key: seg.name, className: 'mopheus-breakdown-row' },
                      h('span', { className: 'mopheus-legend-item' },
                        h('span', { className: 'mopheus-swatch', style: { background: seg.color } }),
                        h('span', null, seg.name),
                      ),
                      h('span', { className: 'mopheus-num' }, `${formatCompact(seg.tokens)} (${seg.pct.toFixed(1)}%)`),
                    )),
              ),
            ),
          ),

          h('section', { className: 'mopheus-card' },
            h('div', { className: 'mopheus-card-head' },
              h('div', { className: 'mopheus-row' },
                h('h2', { className: 'mopheus-card-title' }, t('heatmapTitle')),
                h('span', { className: 'mopheus-card-sub mopheus-num' },
                  `${data.heatmap.totalCalls90d.toLocaleString()} ${t('heatmapCallsUnit')} · ${t('heatmapActiveDays')} ${data.heatmap.activeDays90d}${t('daysUnit')}`,
                ),
              ),
              h('div', { className: 'mopheus-seg', role: 'group' },
                h('button', {
                  type: 'button',
                  className: 'mopheus-seg-btn',
                  'aria-pressed': heatmapMetric === 'calls',
                  onClick: () => setHeatmapMetric('calls'),
                }, t('heatmapMetricCalls')),
                h('button', {
                  type: 'button',
                  className: 'mopheus-seg-btn',
                  'aria-pressed': heatmapMetric === 'tokens',
                  onClick: () => setHeatmapMetric('tokens'),
                }, t('heatmapMetricTokens')),
              ),
            ),
            h('div', { className: 'mopheus-card-body' },
              h('div', { className: 'mopheus-heatmap-scroll' },
                h('div', { className: 'mopheus-heatmap-wrap' },
                  h('div', { className: 'mopheus-heatmap-days' },
                    h('span', { className: 'mopheus-heatmap-daylabel' }, t('weekdaysMon')),
                    h('span', { className: 'mopheus-heatmap-daylabel' }, ''),
                    h('span', { className: 'mopheus-heatmap-daylabel' }, t('weekdaysWed')),
                    h('span', { className: 'mopheus-heatmap-daylabel' }, ''),
                    h('span', { className: 'mopheus-heatmap-daylabel' }, t('weekdaysFri')),
                    h('span', { className: 'mopheus-heatmap-daylabel' }, ''),
                    h('span', { className: 'mopheus-heatmap-daylabel' }, ''),
                  ),
                  h('div', { className: 'mopheus-heatmap-main' },
                    h('div', {
                      className: 'mopheus-heatmap-months',
                      style: { gridTemplateColumns: `repeat(${weekCount}, 13px)` },
                    }, monthColumns.map((label, idx) => h('span', { key: idx, className: 'mopheus-heatmap-month' }, label))),
                    h('div', { className: 'mopheus-heatmap-grid' },
                      data.heatmap.cells.map((cell) => {
                        if (cell.pad) return h('span', { key: cell.key, className: 'mopheus-cell-pad', 'aria-hidden': 'true' })
                        const val = heatmapMetric === 'calls' ? cell.calls : cell.tokens
                        const level = heatmapLevel(val, maxHeatVal)
                        return h('button', {
                          key: cell.key,
                          type: 'button',
                          className: 'mopheus-cell',
                          'data-level': String(level),
                          'data-selected': activeDay?.key === cell.key ? 'true' : 'false',
                          'aria-label': `${cell.date}: ${cell.calls} ${t('heatmapCallsUnit')}, ${cell.tokens.toLocaleString()} tokens`,
                          title: `${cell.date}: ${cell.calls} ${t('heatmapCallsUnit')} / ${cell.tokens.toLocaleString()} tokens`,
                          onMouseEnter: () => setInspectedDay(cell.key),
                          onFocus: () => setInspectedDay(cell.key),
                          onClick: () => setInspectedDay(cell.key),
                        })
                      }),
                    ),
                  ),
                ),
              ),
              h('div', { className: 'mopheus-heatmap-foot' },
                h('div', { className: 'mopheus-scale' },
                  h('span', null, t('heatmapLess')),
                  [0, 1, 2, 3, 4].map((lvl) => h('span', {
                    key: lvl,
                    className: 'mopheus-cell',
                    'data-level': String(lvl),
                    'aria-hidden': 'true',
                    style: { cursor: 'default' },
                  })),
                  h('span', null, t('heatmapMore')),
                ),
              ),
              h('div', { className: 'mopheus-inspector', 'aria-live': 'polite' },
                activeDay === null
                  ? h('span', { className: 'mopheus-muted' }, t('heatmapHint'))
                  : h('div', { className: 'mopheus-breakdown-row' },
                      h('strong', { className: 'mopheus-num' }, activeDay.date),
                      h('span', { className: 'mopheus-num' },
                        `${activeDay.calls.toLocaleString()} ${t('heatmapCallsUnit')}（${t('heatmapSuccess')} ${activeDay.completed} / ${t('heatmapFailed')} ${activeDay.failed}） · ${formatCompact(activeDay.tokens)} Tokens`,
                      ),
                    ),
              ),
            ),
          ),
        ),

        h('section', { className: 'mopheus-card' },
          h('div', { className: 'mopheus-card-head' },
            h('div', { className: 'mopheus-row' },
              h('h2', { className: 'mopheus-card-title' }, t('leaderboardTitle')),
              h('span', { className: 'mopheus-card-sub mopheus-num' }, String(sortedUsers.length)),
            ),
            h('div', { className: 'mopheus-user-controls' },
              h('div', { className: 'mopheus-seg', role: 'group' },
                ['1d', '7d', '30d'].map((winKey) => h('button', {
                  key: winKey,
                  type: 'button',
                  className: 'mopheus-seg-btn',
                  'aria-pressed': userWindow === winKey,
                  onClick: () => setUserWindow(winKey),
                }, t(winKey === '1d' ? 'win1d' : winKey === '7d' ? 'win7d' : 'win30d'))),
              ),
              h('div', { className: 'mopheus-seg', role: 'group' },
                [
                  ['tokens', 'colTokens'],
                  ['calls', 'colCalls'],
                  ['successRate', 'colSuccessRate'],
                  ['durationMs', 'colDuration'],
                ].map(([key, labelKey]) => h('button', {
                  key,
                  type: 'button',
                  className: 'mopheus-seg-btn',
                  'aria-pressed': sortKey === key,
                  onClick: () => toggleSort(key),
                }, t(labelKey), sortKey === key ? ` ${t(sortDir === 'desc' ? 'sortDesc' : 'sortAsc')}` : '')),
              ),
            ),
          ),
          sortedUsers.length === 0
            ? h('p', { className: 'mopheus-muted' }, t('leaderboardEmpty'))
            : h('div', { className: 'mopheus-user-grid' },
                sortedUsers.map((user, idx) => h('article', {
                  key: user.userId || user.userName,
                  className: 'mopheus-user-card',
                },
                  h('div', { className: 'mopheus-user-head' },
                    h('div', { className: 'mopheus-user-id' },
                      h('span', { className: idx < 3 ? 'mopheus-rank mopheus-rank-top' : 'mopheus-rank' }, `#${idx + 1}`),
                      h('span', { className: 'mopheus-user-name', title: user.userName }, user.userName),
                    ),
                    h('span', { className: 'mopheus-user-tokens mopheus-num', title: user.tokens.toLocaleString() }, formatCompact(user.tokens)),
                  ),
                  h('div', { className: 'mopheus-token-bar-bg' },
                    h('div', {
                      className: 'mopheus-token-bar-fill',
                      style: { width: `${Math.max(4, Math.round((user.tokens / maxUserTokens) * 100))}%` },
                    }),
                  ),
                  h('div', { className: 'mopheus-user-stats' },
                    h('div', { className: 'mopheus-mini-stat' },
                      h('span', { className: 'mopheus-mini-label' }, t('colCalls')),
                      h('span', { className: 'mopheus-mini-value' }, user.calls.toLocaleString()),
                    ),
                    h('div', { className: 'mopheus-mini-stat' },
                      h('span', { className: 'mopheus-mini-label' }, t('colSuccessRate')),
                      h('span', { className: 'mopheus-mini-value' },
                        user.successRate === null ? '—' : `${(user.successRate * 100).toFixed(1)}%`,
                      ),
                    ),
                    h('div', { className: 'mopheus-mini-stat' },
                      h('span', { className: 'mopheus-mini-label' }, t('colDuration')),
                      h('span', { className: 'mopheus-mini-value' }, formatDuration(user.durationMs)),
                    ),
                  ),
                  h('div', { className: 'mopheus-user-split' },
                    h('span', null, `${t('tokenSplitDirect')}: ${formatCompact(user.inputOutput)}`),
                    h('span', null, `${t('tokenSplitCache')}: ${formatCompact(user.cache)}`),
                  ),
                )),
              ),
        ),
      )
    }

    function ConsoleTab({
      selected, binary, version,
      upgrade, upgradeError, checking, confirming, upgrading, upgradeRun,
      setConfirming, checkUpgrade, startUpgrade,
      command, setCommand, running, canRun, run, result,
      t,
    }) {
      return h('div', { className: 'mopheus-shell', style: { margin: 0 } },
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
              disabled: checking || upgrading,
            }, checking ? t('checking') : t('checkUpdate')),
            h(InfoPill, { label: t('binary'), value: binary ?? '—' }),
          ),
          upgradeError !== null
            ? h('p', { className: 'mopheus-error', style: { marginTop: '8px' } }, upgradeError)
            : upgrade === null
              ? h('p', { className: 'mopheus-muted', style: { marginTop: '8px' } }, t('checking'))
              : upgrade.updateAvailable === false
                ? h('p', { className: 'mopheus-muted', style: { marginTop: '8px' } }, t('upToDate'))
                : upgrade.updateAvailable === null
                  ? h('p', { className: 'mopheus-muted', style: { marginTop: '8px' } }, t('upgradeUnknown'))
                  : null,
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
          confirming && upgrade?.updateAvailable === true
            ? h('div', { className: 'mopheus-actions', role: 'alert' },
                h('span', { className: 'mopheus-warn' }, t('upgradeConfirm')),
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
            ? h('p', { className: 'mopheus-muted', role: 'status', style: { marginTop: '8px' } }, t('upgrading'))
            : null,
          upgradeRun === null
            ? null
            : h('div', { role: upgradeRun.ok === true ? 'status' : 'alert', style: { marginTop: '8px' } },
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
          h('div', { className: 'mopheus-card-head' },
            h('h2', { className: 'mopheus-card-title' }, t('output')),
          ),
          running
            ? h('p', { className: 'mopheus-muted' }, t('running'))
            : result === null
              ? h('p', { className: 'mopheus-muted' }, t('empty'))
              : renderResult(result, t),
        ),
      )
    }

    function Panel(props) {
      const t = typeof props?.t === 'function' ? props.t : fallbackTranslate
      const [activeTab, setActiveTab] = React.useState('overview')
      const [loading, setLoading] = React.useState(true)
      const [error, setError] = React.useState(null)
      const [profiles, setProfiles] = React.useState([])
      const [active, setActive] = React.useState(null)
      const [version, setVersion] = React.useState(null)
      const [binary, setBinary] = React.useState(null)
      const [profile, setProfile] = React.useState(readStoredProfile)

      const [overview, setOverview] = React.useState(null)
      const [overviewLoading, setOverviewLoading] = React.useState(false)
      const [overviewError, setOverviewError] = React.useState(null)
      const [workspaceFilter, setWorkspaceFilter] = React.useState('__all__')
      const [includeCache, setIncludeCache] = React.useState(true)
      const [heatmapMetric, setHeatmapMetric] = React.useState('calls')
      const [userWindow, setUserWindow] = React.useState('30d')

      const [command, setCommand] = React.useState('ticket list --limit 10')
      const [running, setRunning] = React.useState(false)
      const [result, setResult] = React.useState(null)
      const [upgrade, setUpgrade] = React.useState(null)
      const [upgradeError, setUpgradeError] = React.useState(null)
      const [checking, setChecking] = React.useState(false)
      const [confirming, setConfirming] = React.useState(false)
      const [upgrading, setUpgrading] = React.useState(false)
      const [upgradeRun, setUpgradeRun] = React.useState(null)

      const loadOverview = React.useCallback(async (targetProfile, force) => {
        if (typeof targetProfile !== 'string' || targetProfile === '') {
          setOverview(null)
          setOverviewError(null)
          return
        }
        setOverviewLoading(true)
        setOverviewError(null)
        try {
          const query = `?profile=${encodeURIComponent(targetProfile)}${force === true ? '&refresh=1' : ''}`
          const data = await request('/overview' + query)
          if (data?.ok !== true) {
            setOverview(null)
            setOverviewError(errorText(data, t))
            return
          }
          setOverview(data)
        } catch {
          setOverview(null)
          setOverviewError(t('errHttp'))
        } finally {
          setOverviewLoading(false)
        }
      }, [t])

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
          if (data?.ok === true) await checkUpgrade(true)
        } catch {
          setUpgradeRun({ ok: false, code: 'errHttp' })
        } finally {
          setUpgrading(false)
        }
      }, [checkUpgrade])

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
        setWorkspaceFilter('__all__')
        if (profile !== '') void loadOverview(profile, false)
      }, [profile, loadOverview])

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
      const canRun = running === false && upgrading === false && selected !== null && command.trim() !== ''
      const wsList = Array.isArray(overview?.workspaces) ? overview.workspaces : []

      return h('div', { className: 'mopheus-root' },
        h('style', null, CSS),
        h('div', { className: 'mopheus-shell' },
          h('header', { className: 'mopheus-pagehead' },
            h('div', { className: 'mopheus-head-left' },
              h('h1', { className: 'mopheus-title' }, t('title')),
              h('div', { className: 'mopheus-tabs', role: 'tablist' },
                h('button', {
                  type: 'button',
                  role: 'tab',
                  className: 'mopheus-tab',
                  'aria-selected': activeTab === 'overview',
                  onClick: () => setActiveTab('overview'),
                }, t('tabOverview')),
                h('button', {
                  type: 'button',
                  role: 'tab',
                  className: 'mopheus-tab',
                  'aria-selected': activeTab === 'console',
                  onClick: () => setActiveTab('console'),
                }, t('tabConsole')),
              ),
            ),

            h('div', { className: 'mopheus-headctl' },
              h('select', {
                id: 'dsh-mopheus-profile',
                className: 'mopheus-pill-select',
                'aria-label': t('profile'),
                value: profile,
                disabled: loading || running || profiles.length === 0,
                onChange: (event) => {
                  setProfile(event.target.value)
                  setResult(null)
                },
              }, profiles.map((item) => h('option', { key: item.name, value: item.name },
                item.name + (item.name === active ? ' · ' + t('cliActive') : '')))),

              activeTab === 'overview' && wsList.length > 0
                ? h('select', {
                    id: 'dsh-mopheus-ws-filter',
                    className: 'mopheus-pill-select',
                    'aria-label': t('scopeWorkspace'),
                    value: workspaceFilter,
                    onChange: (event) => setWorkspaceFilter(event.target.value),
                  },
                    h('option', { value: '__all__' }, `${t('allWorkspaces')} (${wsList.length})`),
                    wsList.map((ws) => h('option', { key: ws.id, value: ws.id }, ws.name)),
                  )
                : null,

              activeTab === 'overview'
                ? h('div', { className: 'mopheus-seg', role: 'group', 'aria-label': t('tokenScope') },
                    h('button', {
                      type: 'button',
                      className: 'mopheus-seg-btn',
                      'aria-pressed': includeCache === true,
                      onClick: () => setIncludeCache(true),
                    }, t('tokenWithCache')),
                    h('button', {
                      type: 'button',
                      className: 'mopheus-seg-btn',
                      'aria-pressed': includeCache === false,
                      onClick: () => setIncludeCache(false),
                    }, t('tokenDirectOnly')),
                  )
                : null,

              h('button', {
                type: 'button',
                className: 'mopheus-btn',
                onClick: () => {
                  void load()
                  if (profile !== '') void loadOverview(profile, true)
                },
                disabled: loading || overviewLoading,
              }, loading || overviewLoading ? t('loading') : t('refresh')),
            ),
          ),

          h('div', { className: 'mopheus-meta-strip' },
            h(InfoPill, { label: t('server'), value: selected?.serverUrl ?? '—' }),
            h(InfoPill, { label: t('workspace'), value: selected?.workspaceId ?? '—' }),
            h(InfoPill, { label: t('cliVersion'), value: upgrade?.installed ?? version ?? '—' }),
          ),

          error !== null
            ? h('div', { className: 'mopheus-card', role: 'alert' },
                h('p', { className: 'mopheus-error' }, error),
                h('div', { className: 'mopheus-actions' },
                  h('button', { type: 'button', className: 'mopheus-btn', onClick: () => void load() }, t('retry')),
                ),
              )
            : null,

          profiles.length === 0 && loading === false && error === null
            ? h('div', { className: 'mopheus-card' },
                h('p', { className: 'mopheus-muted' }, t('noProfiles')),
              )
            : null,

          selected !== null && selected.hasToken === false
            ? h('div', { className: 'mopheus-card' },
                h('p', { className: 'mopheus-warn' }, t('noToken')),
              )
            : null,

          activeTab === 'overview'
            ? h(OverviewTab, {
                overview,
                overviewLoading,
                overviewError,
                onRetry: () => void loadOverview(profile, true),
                workspaceFilter,
                includeCache,
                heatmapMetric,
                setHeatmapMetric,
                userWindow,
                setUserWindow,
                t,
              })
            : h(ConsoleTab, {
                selected,
                binary,
                version,
                upgrade,
                upgradeError,
                checking,
                confirming,
                upgrading,
                upgradeRun,
                setConfirming,
                checkUpgrade,
                startUpgrade,
                command,
                setCommand,
                running,
                canRun,
                run,
                result,
                t,
              }),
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
