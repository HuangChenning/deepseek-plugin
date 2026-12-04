/**
 * 浏览器半边：左侧栏的 Mopheus 图标 + 多标签中央面板（概览 / 控制台）。
 *
 * - 左侧栏入口注册在 `sidebar.panellist`，中央面板注册在 `main`；两者的 id/key
 *   相同，宿主会把点击图标的动作接到该面板上。
 * - 配色摒弃灰黑单调，明色下采用洁净白卡与冰蓝底色、深色下采用午夜蓝靛表面；
 *   Token 用量与调用热力图参照控制台仪表盘结构：顶部窗口切换、总用量与缓存命中率
 *   双栏概览、带刻度网格的堆叠柱状图、天蓝-钴蓝热力图及 90 天汇总三指标。
 * - 样式不使用硬编码十六进制色值，自适应宿主明暗主题。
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
      tabLeaderboard: 'Leaderboards',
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
      usageCardTitle: 'Token usage & activity',
      selectedWindowUsage: 'Token usage',
      cacheHitRate: 'Cache hit rate',
      cacheHitSub: 'Cache read share of total input',
      trendModeDaily: 'Daily trend',
      dailyChartNote: 'By calendar day · In/Out & Cache split',
      dailyModelsChartNote: 'By calendar day & model',
      trendTitleHourly: 'Hourly trend',
      hourlyChartNote: 'By local hour (00:00–23:00) & model',
      trendTitleTodayModels: 'Today by model',
      todayHourlyNote: 'CLI aggregates daily · showing today by model',
      modelsUnit: 'models',
      trendTotal: 'total',
      trendDailyAvg: 'daily avg',
      trendHourlyAvg: 'hourly avg',
      win1d: 'Today',
      win7d: '7 days',
      win30d: '30 days',
      winAll: 'All time',
      otherModels: 'Other',
      noTokenData: 'No token consumption in this window.',
      modelBreakdown: 'Model breakdown',
      heatmapTitle: 'Call heatmap',
      heatmapNote: 'Historical activity · independent of range filter above',
      heatmapMetricCalls: 'Calls',
      heatmapMetricTokens: 'Tokens',
      heatmapSummaryTitle: 'Historical summary (22w)',
      heatmapTotalTokens: 'Total tokens',
      heatmapPeakDay: 'Daily peak',
      heatmapActiveDays: 'Active days',
      daysUnit: 'd',
      monthNames: 'Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec',
      heatmapCallsUnit: 'calls',
      heatmapSuccess: 'ok',
      heatmapFailed: 'failed',
      heatmapLess: 'Less',
      heatmapMore: 'More',
      heatmapHint: 'Hover or focus a day cell to inspect exact calls and tokens.',
      wsLeaderboardTitle: 'Workspace leaderboard',
      wsLeaderboardEmpty: 'No workspaces available.',
      wsSelectedBadge: 'Filtered',
      colAgents: 'Agents',
      wsSkillsUnit: 'skills',
      wsJobsUnit: 'jobs',
      leaderboardTitle: 'User leaderboard',
      leaderboardEmpty: 'No user activity recorded in this window.',
      topWorkspaceLabel: 'Top workspace',
      agentLeaderboardTitle: 'Agent leaderboard',
      agentLeaderboardEmpty: 'No agent activity recorded in this window.',
      agentWorkspaceTag: 'Workspace',
      colTokens: 'Tokens',
      colCalls: 'Calls',
      colSuccessRate: 'Success',
      colDuration: 'Duration',
      tokenSplitDirect: 'In/Out',
      tokenSplitCache: 'Cache',
      taskSyncBanner: 'Background incremental task sync is running ({count} cached). Daily model stacks and cross-analytics will update automatically.',
      taskInsightsTitle: 'Task & cross-dimension insights',
      taskInsightsSub: 'Exact per-task usage aggregation · {count} tasks in window',
      taskInsightsEmpty: 'No synced task details in this window yet.',
      insightSourcesLabel: 'Trigger mix',
      insightFailedLabel: 'Failed task tokens',
      insightAvgDurLabel: 'Avg task duration',
      insightResourceLabel: 'Peak memory / Disk I/O',
      triggerMember: 'Member',
      triggerScheduled: 'Scheduled',
      triggerSubtask: 'Subtask',
      agentCallersLabel: 'Top caller',
      userAgentMatrixTitle: 'User × Agent × Model (Top 10)',
      topTasksTitle: 'Top expensive tickets & tasks (Top 10)',
      colPrimaryModel: 'Model',
      colAvgDuration: 'Avg dur',
      colPeakMem: 'Peak mem',
      colDiskWrite: 'Disk write',
      taskStatusDone: 'Done',
      taskStatusFailed: 'Failed',
      taskUntitled: 'Untitled agent task',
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
      weekdaysMon: 'Mon',
      weekdaysTue: 'Tue',
      weekdaysWed: 'Wed',
      weekdaysThu: 'Thu',
      weekdaysFri: 'Fri',
      weekdaysSat: 'Sat',
      weekdaysSun: 'Sun',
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
      guardTitle: 'Agent & Runtime Guard Config',
      guardSub: 'Adjust dynamic token and resource limits per workspace, runtime, or agent.',
      guardWorkspace: 'Workspace',
      guardRuntime: 'Runtime',
      guardAgent: 'Agent',
      guardAllRuntimes: 'Workspace default (no runtime)',
      guardAllAgents: 'All agents (no agent filter)',
      guardUseBoundRuntime: 'Switch to bound runtime',
      guardLoading: 'Loading guard configuration…',
      guardEmptyWs: 'Select or load a workspace first to manage guard limits.',
      guardRouteMissing: 'Guard routes are not active in the Host yet (HTTP 404). Fully quit (Cmd + Q) and reopen DeepSeek Harness Desktop.',
      guardTargetsFailed: 'Failed to load runtimes and agents for this workspace.',
      guardAdvancedShow: 'Show resource & system limits',
      guardAdvancedHide: 'Hide resource & system limits',
      guardSave: 'Save changes',
      guardSaving: 'Saving…',
      guardDiscard: 'Discard edits',
      guardReset: 'Reset to defaults',
      guardResetConfirm: 'Reset dynamic overrides for this scope back to upper-tier defaults?',
      guardResetYes: 'Confirm reset',
      guardSaved: 'Guard configuration updated.',
      guardResetDone: 'Guard configuration reset to defaults.',
      guardInvalidFields: 'Please fix highlighted fields before saving (non-empty valid numbers, or durations like 30s, 5m, 1h).',
      guardCmdPreview: 'CLI equivalent',
      guardTierDefault: 'Default',
      guardTierOverride: 'Override',
      guardEnabled: 'Enable guard',
      guardNetTokens: 'Max net tokens / task',
      guardTotalTokens: 'Max total tokens / task',
      guardMaxTurns: 'Max turns / task',
      guardTokenAlarmRatio: 'Token alarm ratio (0.50–0.95)',
      guardBurnWindow: 'Burn rate window',
      guardBurnTokens: 'Burn rate max net tokens',
      guardIdleTimeout: 'Idle watchdog timeout',
      guardTaskRss: 'Task RSS limit (bytes)',
      guardRuntimeRss: 'Runtime total RSS (bytes)',
      guardMaxProcs: 'Max processes / task',
      guardAlarmRatio: 'Memory alarm ratio (0.50–0.95)',
      guardMemoryGrace: 'Memory grace period',
      guardCpuPercent: 'Max CPU % / task',
      guardCpuGrace: 'CPU grace period',
      guardDiskWriteBytes: 'Max disk write (bytes)',
      guardDiskWriteRate: 'Max disk write rate (B/s)',
      guardMinFreeDisk: 'Min host free disk (bytes)',
      guardDiskGrace: 'Disk I/O grace period',
      guardPsiMem: 'PSI memory avg10 (%)',
      guardPsiIo: 'PSI I/O avg10 (%)',
      guardPsiGrace: 'PSI grace period',
      errInvalidGuardTarget: 'Invalid workspace, runtime, or agent identifier.',
      errMutuallyExclusiveGuardTarget: 'Choose either a runtime or an agent, not both.',
      errInvalidGuardValue: 'Check the input value format and allowed range.',
      errUnknownGuardField: 'Unsupported guard configuration field.',
      errNoGuardChanges: 'Modify at least one setting before saving.',
      errGuardReadFailed: 'Failed to read guard configuration.',
      errBadGuardConfig: 'CLI returned an unreadable guard configuration.',
      errGuardWriteFailed: 'Failed to update guard configuration.',
    }

    const ZH = {
      title: 'Mopheus',
      tabOverview: '概览',
      tabLeaderboard: '排行榜',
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
      usageCardTitle: 'Token 用量详情',
      selectedWindowUsage: 'Token 消耗',
      cacheHitRate: '缓存命中率',
      cacheHitSub: '缓存读取占比',
      trendModeDaily: '每日趋势',
      dailyChartNote: '按自然日统计 · 输入/输出与缓存堆叠',
      dailyModelsChartNote: '按自然日分模型堆叠',
      trendTitleHourly: '小时趋势',
      hourlyChartNote: '按本地时间 00:00–23:00 分模型统计',
      trendTitleTodayModels: '当日模型分布',
      todayHourlyNote: 'CLI 暂仅支持按天统计 · 当日展示各模型分布',
      modelsUnit: '个模型',
      trendTotal: '总量',
      trendDailyAvg: '日均值',
      trendHourlyAvg: '小时均值',
      win1d: '当日',
      win7d: '近 7 天',
      win30d: '近 30 天',
      winAll: '全量',
      otherModels: '其他',
      noTokenData: '该窗口暂无 Token 消耗记录。',
      modelBreakdown: '模型明细',
      heatmapTitle: '调用热力图',
      heatmapNote: '历史用量 · 不随上方日期筛选变化',
      heatmapMetricCalls: '调用次数',
      heatmapMetricTokens: 'Token',
      heatmapSummaryTitle: '历史累计概览（近 22 周）',
      heatmapTotalTokens: '累计 Token',
      heatmapPeakDay: '单日峰值',
      heatmapActiveDays: '活跃天数',
      daysUnit: '天',
      monthNames: '1月,2月,3月,4月,5月,6月,7月,8月,9月,10月,11月,12月',
      heatmapCallsUnit: '次',
      heatmapSuccess: '成功',
      heatmapFailed: '失败',
      heatmapLess: '少',
      heatmapMore: '多',
      heatmapHint: '悬停或聚焦任意日期格子查看当日调用与 Token 明细。',
      wsLeaderboardTitle: 'Workspace 使用排行',
      wsLeaderboardEmpty: '暂无可用工作区。',
      wsSelectedBadge: '当前筛选',
      colAgents: '智能体',
      wsSkillsUnit: '技能',
      wsJobsUnit: '定时',
      leaderboardTitle: '使用者排行',
      leaderboardEmpty: '该时间窗口内暂无使用者调用记录。',
      topWorkspaceLabel: '最多 Workspace',
      agentLeaderboardTitle: '智能体使用排行',
      agentLeaderboardEmpty: '该时间窗口内暂无智能体调用记录。',
      agentWorkspaceTag: '所属区',
      colTokens: 'Token',
      colCalls: '调用次数',
      colSuccessRate: '成功率',
      colDuration: '耗时',
      tokenSplitDirect: '输入/输出',
      tokenSplitCache: '缓存',
      taskSyncBanner: '任务明细后台增量同步中（已缓存 {count} 条），完成后将自动升级分模型每日趋势与交叉明细。',
      taskInsightsTitle: '任务与交叉明细洞察',
      taskInsightsSub: '基于单任务 × 模型明细精确统计 · 本窗口 {count} 条任务',
      taskInsightsEmpty: '该窗口暂无已同步的任务明细记录。',
      insightSourcesLabel: '触发来源分布',
      insightFailedLabel: '失败任务损耗',
      insightAvgDurLabel: '单任务均耗时',
      insightResourceLabel: '内存峰值 / 磁盘写入',
      triggerMember: '人工',
      triggerScheduled: '定时',
      triggerSubtask: '子任务',
      agentCallersLabel: '主力调用',
      userAgentMatrixTitle: '人 × 智能体 × 模型 精确归因（Top 10）',
      topTasksTitle: '高消耗工单 / 任务与资源明细（Top 10）',
      colPrimaryModel: '主模型',
      colAvgDuration: '均耗时',
      colPeakMem: '峰值内存',
      colDiskWrite: '磁盘写入',
      taskStatusDone: '成功',
      taskStatusFailed: '失败',
      taskUntitled: '无工单标题任务',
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
      weekdaysTue: '二',
      weekdaysWed: '三',
      weekdaysThu: '四',
      weekdaysFri: '五',
      weekdaysSat: '六',
      weekdaysSun: '日',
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
      guardTitle: '智能体与运行时守卫配置',
      guardSub: '按工作区、Runtime 或指定智能体调整 Token 配额与系统资源上限（对应 mopheus guard config）。',
      guardWorkspace: '工作区',
      guardRuntime: 'Runtime',
      guardAgent: '智能体',
      guardAllRuntimes: '工作区默认（不指定 Runtime）',
      guardAllAgents: '不指定智能体',
      guardUseBoundRuntime: '切到其绑定 Runtime',
      guardLoading: '正在读取守卫配置…',
      guardEmptyWs: '当前暂无可用工作区，请先刷新环境或切换 Profile。',
      guardRouteMissing: '后端 Host 尚未加载守卫配置接口（HTTP 404），请彻底退出（Cmd + Q）并重新打开 DeepSeek Harness Desktop 后再试。',
      guardTargetsFailed: '读取该工作区下的 Runtime 与智能体列表失败，请点击刷新重试。',
      guardAdvancedShow: '展开系统资源上限（内存 / CPU / 磁盘 / PSI）',
      guardAdvancedHide: '收起系统资源上限',
      guardSave: '保存设置',
      guardSaving: '保存中…',
      guardDiscard: '放弃修改',
      guardReset: '重置为上级默认',
      guardResetConfirm: '确认清除当前层级的动态覆盖并恢复上级默认配置？',
      guardResetYes: '确认重置',
      guardSaved: '守卫配置已更新。',
      guardResetDone: '已恢复上级默认配置。',
      guardInvalidFields: '请先修正标红配置项（数字不可为空且需在合法范围内，时长格式如 30s、5m、1h）后再保存。',
      guardCmdPreview: '对应 CLI 命令',
      guardTierDefault: '默认',
      guardTierOverride: '覆盖',
      guardEnabled: '启用守卫',
      guardNetTokens: '单任务净 Token 上限',
      guardTotalTokens: '单任务总 Token 上限',
      guardMaxTurns: '单任务最大轮次',
      guardTokenAlarmRatio: 'Token 告警水位（0.50–0.95）',
      guardBurnWindow: '燃烧速率统计窗口',
      guardBurnTokens: '窗口最大净 Token',
      guardIdleTimeout: '空闲看门狗超时',
      guardTaskRss: '单任务内存 RSS 上限（字节）',
      guardRuntimeRss: 'Runtime 总内存上限（字节）',
      guardMaxProcs: '单任务最大进程数',
      guardAlarmRatio: '内存告警水位（0.50–0.95）',
      guardMemoryGrace: '内存超限宽限期',
      guardCpuPercent: '单任务最大 CPU（%）',
      guardCpuGrace: 'CPU 超限宽限期',
      guardDiskWriteBytes: '单任务磁盘累计写入上限（字节）',
      guardDiskWriteRate: '磁盘持续写入速率上限（B/s）',
      guardMinFreeDisk: '宿主机最小剩余磁盘（字节）',
      guardDiskGrace: '磁盘 IO 宽限期',
      guardPsiMem: 'PSI 内存 avg10 阈值（%）',
      guardPsiIo: 'PSI IO avg10 阈值（%）',
      guardPsiGrace: 'PSI 压力宽限期',
      errInvalidGuardTarget: '工作区、Runtime 或智能体 ID 格式无效。',
      errMutuallyExclusiveGuardTarget: 'Runtime 与智能体只能二选一，无法同时指定。',
      errInvalidGuardValue: '配置项数值或时长格式不合法（比例需在 0.50–0.95，时长形如 30s、5m、1h）。',
      errUnknownGuardField: '不支持的守卫配置字段。',
      errNoGuardChanges: '请先修改至少一项配置后再保存。',
      errGuardReadFailed: '读取守卫配置失败。',
      errBadGuardConfig: 'CLI 返回的守卫配置无法解析。',
      errGuardWriteFailed: '更新守卫配置失败。',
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
      'hsl(217 90% 56%)',
      'hsl(28 92% 54%)',
      'hsl(258 84% 64%)',
      'hsl(164 72% 42%)',
      'hsl(345 78% 58%)',
      'hsl(196 86% 48%)',
    ]
    const OTHER_MODEL_COLOR = 'hsl(215 22% 62%)'

    const CSS = `
.mopheus-root {
  --mp-blue: hsl(217 90% 56%);
  --mp-blue-deep: hsl(224 76% 42%);
  --mp-orange: hsl(28 92% 54%);
  --mp-violet: hsl(258 84% 64%);
  --mp-emerald: hsl(164 72% 42%);
  --mp-cyan: hsl(196 86% 48%);
  --mp-gold: hsl(42 94% 52%);
  --mp-bronze: hsl(24 86% 56%);
  --mp-canvas: hsl(216 33% 97%);
  --mp-card: hsl(0 0% 100%);
  --mp-card-sub: hsl(216 32% 97%);
  --mp-border: hsl(216 22% 89%);
  --mp-border-soft: hsl(216 24% 93%);
  --mp-ink: hsl(222 30% 14%);
  --mp-ink-muted: hsl(218 14% 46%);
  --mp-shadow: 0 1px 3px hsl(220 40% 20% / 0.05);
  --mp-heat-0: hsl(218 20% 94%);
  --mp-heat-1: hsl(214 95% 89%);
  --mp-heat-2: hsl(214 92% 74%);
  --mp-heat-3: hsl(217 90% 56%);
  --mp-heat-4: hsl(224 76% 36%);
  box-sizing: border-box;
  height: 100%;
  overflow-y: auto;
  scrollbar-gutter: stable;
  padding: calc(20px + var(--dsh-frame-top-clearance, 0px)) 18px 28px;
  background:
    radial-gradient(640px 240px at 10% 0%, hsl(217 90% 56% / 0.06), transparent 70%),
    var(--mp-canvas, var(--dsw-alias-bg-base));
  color: var(--mp-ink, var(--dsw-alias-label-primary));
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
  font-size: 13px;
  line-height: 1.45;
}
body[data-ds-dark-theme] .mopheus-root {
  --mp-canvas: hsl(224 38% 12%);
  --mp-card: hsl(223 32% 17%);
  --mp-card-sub: hsl(223 30% 21%);
  --mp-border: hsl(222 28% 27%);
  --mp-border-soft: hsl(222 28% 23%);
  --mp-ink: hsl(216 32% 94%);
  --mp-ink-muted: hsl(216 20% 68%);
  --mp-shadow: 0 2px 8px hsl(224 60% 4% / 0.35);
  --mp-heat-0: hsl(223 26% 23%);
  --mp-heat-1: hsl(217 58% 30%);
  --mp-heat-2: hsl(216 74% 42%);
  --mp-heat-3: hsl(215 88% 55%);
  --mp-heat-4: hsl(208 94% 68%);
  background:
    radial-gradient(640px 240px at 10% 0%, hsl(217 90% 56% / 0.14), transparent 70%),
    radial-gradient(520px 220px at 90% 2%, hsl(258 84% 64% / 0.10), transparent 70%),
    var(--mp-canvas);
}
.mopheus-shell {
  max-width: 1220px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.mopheus-pagehead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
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
  border-radius: 10px;
  background: var(--mp-card);
  border: 1px solid var(--mp-border);
  box-shadow: var(--mp-shadow);
}
.mopheus-tab {
  height: 26px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--mp-ink-muted);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: color 120ms ease, background-color 120ms ease;
}
.mopheus-tab:hover {
  color: var(--mp-ink);
}
.mopheus-tab[aria-selected="true"] {
  background: color-mix(in srgb, var(--mp-blue) 14%, var(--mp-card));
  color: var(--mp-blue);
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
  height: 30px;
  max-width: 240px;
  padding: 0 10px;
  color: var(--mp-ink);
  background: var(--mp-card);
  border: 1px solid var(--mp-border);
  border-radius: 8px;
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  outline: none;
  cursor: pointer;
  box-shadow: var(--mp-shadow);
}
.mopheus-pill-select:focus {
  border-color: var(--mp-blue);
}
.mopheus-btn {
  height: 30px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--mp-border);
  background: var(--mp-card);
  color: var(--mp-ink);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  box-shadow: var(--mp-shadow);
  transition: background-color 120ms ease, border-color 120ms ease;
}
.mopheus-btn:hover:not(:disabled) {
  background: var(--mp-card-sub);
  border-color: var(--mp-blue);
}
.mopheus-btn:disabled {
  opacity: 0.5;
  cursor: default;
}
.mopheus-btn-primary {
  background: var(--mp-blue);
  border-color: var(--mp-blue);
  color: hsl(0 0% 100%);
  font-weight: 600;
}
.mopheus-btn-primary:hover:not(:disabled) {
  background: var(--mp-blue-deep);
  border-color: var(--mp-blue-deep);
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
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--mp-card);
  border: 1px solid var(--mp-border-soft);
  font-size: 12px;
  line-height: 18px;
}
.mopheus-pill-label {
  color: var(--mp-ink-muted);
  flex: none;
}
.mopheus-pill-val {
  color: var(--mp-ink);
  font-family: var(--dsw-font-mono, var(--dsw-font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace));
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 320px;
}
.mopheus-card {
  box-sizing: border-box;
  background: var(--mp-card);
  border: 1px solid var(--mp-border);
  border-radius: 12px;
  padding: 14px 16px;
  box-shadow: var(--mp-shadow);
  min-width: 0;
}
.mopheus-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding-bottom: 10px;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--mp-border-soft);
}
.mopheus-card-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--mp-ink);
}
.mopheus-card-sub {
  margin: 0;
  color: var(--mp-ink-muted);
  font-size: 12px;
  font-weight: 400;
}
.mopheus-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 8px;
  background: var(--mp-card-sub);
  border: 1px solid var(--mp-border);
}
.mopheus-seg-btn {
  height: 24px;
  padding: 0 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--mp-ink-muted);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}
.mopheus-seg-btn[aria-pressed="true"] {
  background: var(--mp-card);
  color: var(--mp-ink);
  font-weight: 600;
  box-shadow: var(--mp-shadow);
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
  --kpi-accent: var(--mp-blue);
  box-sizing: border-box;
  background: var(--mp-card);
  border: 1px solid var(--mp-border);
  border-top: 2px solid var(--kpi-accent);
  border-radius: 12px;
  padding: 12px 14px;
  box-shadow: var(--mp-shadow);
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.mopheus-kpi-card[data-tone="violet"] { --kpi-accent: var(--mp-violet); }
.mopheus-kpi-card[data-tone="emerald"] { --kpi-accent: var(--mp-emerald); }
.mopheus-kpi-card[data-tone="amber"] { --kpi-accent: var(--mp-orange); }
.mopheus-kpi-label {
  color: var(--mp-ink-muted);
  font-size: 12px;
  font-weight: 600;
}
.mopheus-kpi-value {
  font-size: 22px;
  font-weight: 600;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  color: var(--mp-ink);
}
.mopheus-kpi-sub {
  color: var(--mp-ink-muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mopheus-usage-top {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 28px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--mp-border-soft);
}
@media (max-width: 720px) {
  .mopheus-usage-top {
    grid-template-columns: 1fr;
    gap: 14px;
  }
}
.mopheus-usage-stat {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.mopheus-usage-stat + .mopheus-usage-stat::before {
  content: "";
  position: absolute;
  left: -14px;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--mp-border-soft);
}
@media (max-width: 720px) {
  .mopheus-usage-stat + .mopheus-usage-stat {
    border-top: 1px solid var(--mp-border-soft);
    padding-top: 12px;
  }
  .mopheus-usage-stat + .mopheus-usage-stat::before {
    display: none;
  }
}
.mopheus-usage-hero {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.mopheus-usage-num {
  font-size: 24px;
  font-weight: 700;
  line-height: 1.15;
  font-variant-numeric: tabular-nums;
  color: var(--mp-ink);
}
.mopheus-usage-unit {
  font-size: 12px;
  color: var(--mp-ink-muted);
}
.mopheus-cache-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.mopheus-cache-pct {
  font-size: 18px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--mp-ink);
}
.mopheus-progress-track {
  height: 6px;
  width: 100%;
  border-radius: 999px;
  background: var(--mp-border-soft);
  overflow: hidden;
}
.mopheus-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--mp-blue);
  transition: width 180ms ease;
}
.mopheus-usage-split {
  padding-top: 14px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 28px;
  align-items: stretch;
}
.mopheus-usage-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
@media (max-width: 920px) {
  .mopheus-usage-split {
    grid-template-columns: 1fr;
    gap: 18px;
  }
}
.mopheus-pane-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.mopheus-pane-title-group {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
}
.mopheus-pane-stats {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: var(--mp-ink-muted);
  font-variant-numeric: tabular-nums;
}
.mopheus-pane-stats strong {
  color: var(--mp-ink);
}
.mopheus-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin-top: 8px;
}
.mopheus-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--mp-ink-muted);
}
.mopheus-swatch {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  flex: none;
}
.mopheus-plot-box {
  margin-top: 12px;
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr);
  gap: 8px;
  align-items: stretch;
}
.mopheus-yaxis {
  height: 152px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-end;
  font-size: 11px;
  color: var(--mp-ink-muted);
  font-variant-numeric: tabular-nums;
  font-family: var(--dsw-font-mono, var(--dsw-font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace));
}
.mopheus-plot-area {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.mopheus-plot-grid {
  position: relative;
  height: 152px;
  display: flex;
  align-items: flex-end;
  gap: 6px;
  padding: 0 4px;
  border-bottom: 1px solid var(--mp-border);
}
.mopheus-gridline {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px dashed var(--mp-border-soft);
  pointer-events: none;
}
.mopheus-bar-btn {
  position: relative;
  z-index: 1;
  flex: 1 1 0;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.mopheus-bar-col {
  width: 100%;
  max-width: 44px;
  display: flex;
  flex-direction: column-reverse;
  border-radius: 4px 4px 0 0;
  overflow: hidden;
  transition: filter 120ms ease, transform 120ms ease;
}
.mopheus-bar-btn:hover .mopheus-bar-col,
.mopheus-bar-btn[aria-pressed="true"] .mopheus-bar-col {
  filter: brightness(1.06);
  outline: 2px solid color-mix(in srgb, var(--mp-blue) 45%, transparent);
  outline-offset: 1px;
}
.mopheus-bar-seg {
  width: 100%;
}
.mopheus-xaxis {
  display: flex;
  gap: 6px;
  padding: 0 4px;
  min-height: 16px;
}
.mopheus-xaxis-models {
  align-items: flex-start;
}
.mopheus-xlabel {
  position: relative;
  flex: 1 1 0;
  min-width: 0;
  min-height: 16px;
}
.mopheus-xlabel-text {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  font-size: 11px;
  line-height: 16px;
  color: var(--mp-ink-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.mopheus-xlabel-model {
  display: block;
  text-align: center;
  font-size: 11px;
  line-height: 1.3;
  color: var(--mp-ink-muted);
  overflow-wrap: anywhere;
  white-space: normal;
}
.mopheus-xlabel[data-align="start"] .mopheus-xlabel-text {
  left: 0;
  transform: none;
}
.mopheus-xlabel[data-align="end"] .mopheus-xlabel-text {
  left: auto;
  right: 0;
  transform: none;
}
.mopheus-inspector {
  margin-top: 12px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--mp-card-sub);
  border: 1px solid var(--mp-border-soft);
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
.mopheus-heatmap-wrap {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 100%;
}
.mopheus-heatmap-months-row {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr);
  gap: 8px;
  align-items: end;
}
.mopheus-heatmap-body {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr);
  gap: 8px;
  align-items: stretch;
}
.mopheus-heatmap-days {
  display: grid;
  grid-template-rows: repeat(7, minmax(0, 1fr));
  gap: 4px;
}
.mopheus-heatmap-daylabel {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  font-size: 11px;
  color: var(--mp-ink-muted);
}
.mopheus-heatmap-months {
  display: grid;
  gap: 4px;
  min-height: 16px;
}
.mopheus-heatmap-month {
  font-size: 11px;
  color: var(--mp-ink-muted);
  white-space: nowrap;
  overflow: visible;
}
.mopheus-heatmap-grid {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(7, minmax(0, 1fr));
  gap: 4px;
  width: 100%;
}
.mopheus-cell {
  width: 100%;
  aspect-ratio: 1;
  padding: 0;
  border-radius: 4px;
  border: 0;
  background: var(--mp-heat-0);
  cursor: pointer;
}
.mopheus-scale-cell {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  background: var(--mp-heat-0);
}
.mopheus-scale-cell[data-level="1"] { background: var(--mp-heat-1); }
.mopheus-scale-cell[data-level="2"] { background: var(--mp-heat-2); }
.mopheus-scale-cell[data-level="3"] { background: var(--mp-heat-3); }
.mopheus-scale-cell[data-level="4"] { background: var(--mp-heat-4); }
.mopheus-cell[data-level="1"] { background: var(--mp-heat-1); }
.mopheus-cell[data-level="2"] { background: var(--mp-heat-2); }
.mopheus-cell[data-level="3"] { background: var(--mp-heat-3); }
.mopheus-cell[data-level="4"] { background: var(--mp-heat-4); }
.mopheus-cell[data-selected="true"] {
  outline: 2px solid var(--mp-ink);
  outline-offset: 1px;
}
.mopheus-cell-pad {
  width: 100%;
  aspect-ratio: 1;
}
.mopheus-heatmap-foot {
  margin-top: 8px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
}
.mopheus-scale {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--mp-ink-muted);
}
.mopheus-heat-summary {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--mp-border-soft);
}
.mopheus-heat-kpis {
  margin-top: 8px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.mopheus-heat-kpi-val {
  font-size: 18px;
  font-weight: 700;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  color: var(--mp-ink);
}
.mopheus-heat-kpi-label {
  font-size: 11.5px;
  color: var(--mp-ink-muted);
  margin-top: 2px;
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
  background: var(--mp-card-sub);
  border: 1px solid var(--mp-border);
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  transition: border-color 120ms ease;
}
.mopheus-user-card:hover {
  border-color: var(--mp-blue);
}
.mopheus-ws-card {
  text-align: left;
  font: inherit;
  color: inherit;
  cursor: pointer;
  width: 100%;
}
.mopheus-ws-card[data-selected="true"] {
  border-color: var(--mp-blue);
  background: color-mix(in srgb, var(--mp-blue) 8%, var(--mp-card));
}
.mopheus-ws-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--mp-blue) 14%, var(--mp-card));
  color: var(--mp-blue);
  font-size: 11px;
  font-weight: 600;
  flex: none;
}
.mopheus-user-attrib {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--mp-border-soft);
}
.mopheus-attrib-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 11.5px;
  min-width: 0;
}
.mopheus-attrib-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.mopheus-attrib-label {
  color: var(--mp-ink-muted);
  flex: none;
}
.mopheus-attrib-name {
  color: var(--mp-ink);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.mopheus-attrib-tag {
  color: var(--mp-ink-muted);
  font-size: 11.5px;
  font-weight: 600;
  flex: none;
}
.mopheus-user-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.mopheus-agent-head {
  align-items: flex-start;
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
  background: var(--mp-card);
  border: 1px solid var(--mp-border);
  color: var(--mp-ink-muted);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  flex: none;
}
.mopheus-rank-1 {
  background: color-mix(in srgb, var(--mp-gold) 18%, var(--mp-card));
  border-color: color-mix(in srgb, var(--mp-gold) 52%, transparent);
  color: color-mix(in srgb, var(--mp-gold) 85%, var(--mp-ink));
}
.mopheus-rank-2 {
  background: color-mix(in srgb, var(--mp-cyan) 18%, var(--mp-card));
  border-color: color-mix(in srgb, var(--mp-cyan) 50%, transparent);
  color: color-mix(in srgb, var(--mp-cyan) 85%, var(--mp-ink));
}
.mopheus-rank-3 {
  background: color-mix(in srgb, var(--mp-bronze) 18%, var(--mp-card));
  border-color: color-mix(in srgb, var(--mp-bronze) 50%, transparent);
  color: color-mix(in srgb, var(--mp-bronze) 85%, var(--mp-ink));
}
.mopheus-user-name {
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mopheus-agent-name {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.mopheus-user-tokens {
  font-size: 13px;
  font-weight: 600;
  color: var(--mp-blue);
  flex: none;
}
.mopheus-token-bar-bg {
  height: 4px;
  width: 100%;
  border-radius: 999px;
  background: var(--mp-border-soft);
  overflow: hidden;
}
.mopheus-token-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--mp-blue), var(--mp-cyan));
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
  color: var(--mp-ink-muted);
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
  border-top: 1px solid var(--mp-border-soft);
  color: var(--mp-ink-muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.mopheus-insight-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}
@media (max-width: 920px) {
  .mopheus-insight-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.mopheus-insight-subhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 14px 0 8px;
}
.mopheus-insight-subhead h3 {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--mp-ink);
}
.mopheus-badge-pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  border-radius: 999px;
  border: 1px solid var(--mp-border);
  background: var(--mp-card);
  color: var(--mp-ink-muted);
  font-size: 11px;
  font-weight: 500;
}
.mopheus-badge-pill[data-tone="danger"] {
  border-color: color-mix(in srgb, var(--mp-rose) 48%, transparent);
  color: var(--mp-rose);
}
.mopheus-badge-pill[data-tone="ok"] {
  border-color: color-mix(in srgb, var(--mp-emerald) 48%, transparent);
  color: var(--mp-emerald);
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
  color: var(--mp-ink-muted);
  font-size: 12px;
  font-weight: 500;
}
.mopheus-muted {
  color: var(--mp-ink-muted);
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
  color: var(--mp-ink);
  background: var(--mp-card-sub);
  border: 1px solid var(--mp-border);
  border-radius: 8px;
  font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace));
  font-size: 12px;
  outline: none;
}
.mopheus-input:focus {
  border-color: var(--mp-blue);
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
  border: 1px solid var(--mp-border);
  background: var(--mp-card-sub);
  color: var(--mp-ink-muted);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.mopheus-chip:hover:not(:disabled) {
  color: var(--mp-ink);
  border-color: var(--mp-blue);
}
.mopheus-chip:disabled {
  opacity: 0.5;
  cursor: default;
}
.mopheus-note {
  margin: 10px 0 0;
  color: var(--mp-ink-muted);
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
  color: var(--mp-ink-muted);
  font-size: 12px;
}
.mopheus-result-meta {
  color: var(--mp-ink-muted);
  font-size: 11.5px;
  margin: 8px 0 0;
  font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace));
  word-break: break-all;
}
.mopheus-guard-targets {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 10px;
}
.mopheus-guard-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-top: 12px;
}
@media (max-width: 980px) {
  .mopheus-guard-targets {
    grid-template-columns: minmax(0, 1fr);
  }
  .mopheus-guard-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 600px) {
  .mopheus-guard-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
.mopheus-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--mp-border-soft);
  background: var(--mp-card-sub);
}
.mopheus-field[data-dirty="true"] {
  border-color: var(--mp-blue);
  background: color-mix(in srgb, var(--mp-blue) 6%, var(--mp-card));
}
.mopheus-field[data-invalid="true"] {
  border-color: var(--dsw-alias-state-error-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--mp-card));
}
.mopheus-field-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.mopheus-field-label {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--mp-ink-muted);
}
.mopheus-field-input {
  width: 100%;
  box-sizing: border-box;
  height: 30px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--mp-border);
  background: var(--mp-card);
  color: var(--mp-ink);
  font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace));
  font-size: 12px;
  outline: none;
}
.mopheus-field-input:focus {
  border-color: var(--mp-blue);
}
.mopheus-field-hint {
  font-size: 11px;
  color: var(--mp-ink-muted);
}
.mopheus-switch-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 30px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--mp-ink);
  cursor: pointer;
}
.mopheus-cmd-preview {
  margin-top: 12px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--mp-border-soft);
  background: var(--mp-card-sub);
  font-family: var(--dsw-font-mono, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace));
  font-size: 11.5px;
  color: var(--mp-ink-muted);
  word-break: break-all;
}
.mopheus-stream {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
  color: var(--mp-ink-muted);
  font-size: 11.5px;
}
.mopheus-copy {
  height: 22px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--mp-border);
  background: var(--mp-card-sub);
  color: var(--mp-ink-muted);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.mopheus-copy:hover {
  color: var(--mp-ink);
  border-color: var(--mp-blue);
}
.mopheus-pre {
  margin: 6px 0 0;
  padding: 10px 12px;
  max-height: 48vh;
  overflow: auto;
  background: var(--mp-card-sub);
  border: 1px solid var(--mp-border);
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
.mopheus-bar-btn:focus-visible,
.mopheus-cell:focus-visible {
  outline: 2px solid var(--mp-blue);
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
      if (text === '') return { ok: false, httpStatus: response.status, code: 'errHttp', error: `HTTP ${response.status}` }
      try {
        const parsed = JSON.parse(text)
        if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return { httpStatus: response.status, ...parsed }
        }
        return parsed
      } catch {
        return { ok: false, httpStatus: response.status, code: 'errHttp', error: `HTTP ${response.status}` }
      }
    }

    function errorText(payload, t) {
      const code = typeof payload?.code === 'string' ? payload.code : ''
      if (code !== '') {
        const key = code.startsWith('err') ? code : 'err' + code.charAt(0).toUpperCase() + code.slice(1)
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

    function formatBytes(bytes) {
      const n = Math.max(0, Number(bytes) || 0)
      if (n >= 1024 ** 3) return `${(n / (1024 ** 3)).toFixed(2)} GB`
      if (n >= 1024 ** 2) return `${(n / (1024 ** 2)).toFixed(1)} MB`
      if (n >= 1024) return `${(n / 1024).toFixed(0)} KB`
      return `${Math.round(n)} B`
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

    function shortMd(iso) {
      const parts = String(iso ?? '').split('-')
      return parts.length === 3 ? `${parts[1]}/${parts[2]}` : iso
    }

    function aggregateOverview(overview, workspaceFilter, includeCache, usageWindow, wsWindow, agentWindow, userWindow, t, insightWindow = '30d') {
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

      const summarizeModelEntries = (entries) => {
        const grouped = new Map()
        let input = 0
        let output = 0
        let cacheRead = 0
        let cacheWrite = 0
        for (const [modelName, stats] of entries) {
          input += stats.input ?? 0
          output += stats.output ?? 0
          cacheRead += stats.cacheRead ?? 0
          cacheWrite += stats.cacheWrite ?? 0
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
        const promptTotal = input + cacheRead + cacheWrite
        const cacheHitRate = promptTotal > 0 ? (cacheRead / promptTotal) * 100 : 0
        return {
          total,
          inputOutput: input + output,
          cache: cacheRead + cacheWrite,
          cacheHitRate,
          segments,
        }
      }

      const bars = windowKeys.map((winKey) => ({
        key: winKey,
        label: windowLabels[winKey],
        ...summarizeModelEntries(rawWindowModels[winKey].entries()),
      }))

      const hasHourly = targetWorkspaces.some((ws) => Array.isArray(byWs[ws.id]?.hourly) && byWs[ws.id].hourly.length === 24)
      const hourlyBuckets = Array.from({ length: 24 }, (_, hour) => ({
        hour,
        calls: 0,
        models: new Map(),
      }))
      if (hasHourly) {
        for (const ws of targetWorkspaces) {
          const rows = byWs[ws.id]?.hourly
          if (!Array.isArray(rows) || rows.length !== 24) continue
          for (const row of rows) {
            const hr = row?.hour
            if (typeof hr !== 'number' || hr < 0 || hr >= 24) continue
            hourlyBuckets[hr].calls += row.calls ?? 0
            for (const [modelName, stats] of Object.entries(row.models ?? {})) {
              const prev = hourlyBuckets[hr].models.get(modelName) ?? { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
              prev.input += stats.input ?? 0
              prev.output += stats.output ?? 0
              prev.cacheRead += stats.cacheRead ?? 0
              prev.cacheWrite += stats.cacheWrite ?? 0
              hourlyBuckets[hr].models.set(modelName, prev)
            }
          }
        }
      }
      const hourlySeries = hourlyBuckets.map((bucket) => {
        const summary = summarizeModelEntries(bucket.models.entries())
        return {
          key: `h-${bucket.hour}`,
          hour: bucket.hour,
          label: `${String(bucket.hour).padStart(2, '0')}:00`,
          calls: bucket.calls,
          tokens: summary.total,
          inputOutput: summary.inputOutput,
          cache: summary.cache,
          segments: summary.segments,
        }
      })

      const hasDailyModels = targetWorkspaces.length > 0
        && targetWorkspaces.every((ws) => byWs[ws.id]?.dailyModels !== null && byWs[ws.id]?.dailyModels !== undefined)
      const dailyModelsByDate = new Map()
      if (hasDailyModels) {
        for (const ws of targetWorkspaces) {
          for (const [dateKey, modelMap] of Object.entries(byWs[ws.id].dailyModels)) {
            let accMap = dailyModelsByDate.get(dateKey)
            if (!accMap) {
              accMap = new Map()
              dailyModelsByDate.set(dateKey, accMap)
            }
            for (const [modelName, stats] of Object.entries(modelMap ?? {})) {
              const prev = accMap.get(modelName) ?? { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
              prev.input += stats.input ?? 0
              prev.output += stats.output ?? 0
              prev.cacheRead += stats.cacheRead ?? 0
              prev.cacheWrite += stats.cacheWrite ?? 0
              accMap.set(modelName, prev)
            }
          }
        }
      }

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
      const startDate = overview?.windows?.fromHeatmap
        ? parseIsoDate(overview.windows.fromHeatmap)
        : new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() - 153)
      const leadPads = (startDate.getDay() + 6) % 7
      const cells = []
      for (let i = 0; i < leadPads; i += 1) cells.push({ pad: true, key: `pad-${i}` })
      const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())
      let totalCalls90d = 0
      let totalTokens90d = 0
      let peakTokens90d = 0
      let peakCalls90d = 0
      let activeDays90d = 0
      const allDays = []
      while (cursor <= endDate) {
        const iso = formatIsoDate(cursor)
        const rec = dailyMap.get(iso) ?? {
          date: iso, input: 0, output: 0, cacheRead: 0, cacheWrite: 0,
          calls: 0, completed: 0, failed: 0, durationMs: 0,
        }
        const tokens = tokenTotal(rec, includeCache)
        totalCalls90d += rec.calls
        totalTokens90d += tokens
        if (tokens > peakTokens90d) peakTokens90d = tokens
        if (rec.calls > peakCalls90d) peakCalls90d = rec.calls
        if (rec.calls > 0 || tokens > 0) activeDays90d += 1
        const dayModelMap = dailyModelsByDate.get(iso)
        const dayObj = {
          pad: false,
          key: iso,
          ...rec,
          inputOutput: rec.input + rec.output,
          cache: rec.cacheRead + rec.cacheWrite,
          tokens,
          segments: hasDailyModels && dayModelMap ? summarizeModelEntries(dayModelMap.entries()).segments : null,
          month: cursor.getMonth() + 1,
          dayOfMonth: cursor.getDate(),
        }
        cells.push(dayObj)
        allDays.push(dayObj)
        cursor.setDate(cursor.getDate() + 1)
      }

      const windowDayCount = usageWindow === '1d' ? 1 : usageWindow === '7d' ? 7 : 30
      const dailySeries = allDays.slice(-windowDayCount)

      const wsWinEnd = overview?.windows?.today ?? ''
      const wsWinStart = wsWindow === 'all'
        ? ''
        : wsWindow === '1d'
          ? (overview?.windows?.today ?? '')
          : wsWindow === '7d'
            ? (overview?.windows?.from7d ?? '')
            : (overview?.windows?.from30d ?? '')
      const workspaceRankings = allWorkspaces.map((ws) => {
        const rows = byWs[ws.id]?.daily ?? []
        let input = 0
        let output = 0
        let cacheRead = 0
        let cacheWrite = 0
        let calls = 0
        let completed = 0
        let failed = 0
        let durationMs = 0
        for (const row of rows) {
          if (wsWinStart !== '' && row.date < wsWinStart) continue
          if (wsWinEnd !== '' && row.date > wsWinEnd) continue
          input += row.input ?? 0
          output += row.output ?? 0
          cacheRead += row.cacheRead ?? 0
          cacheWrite += row.cacheWrite ?? 0
          calls += row.calls ?? 0
          completed += row.completed ?? 0
          failed += row.failed ?? 0
          durationMs += row.durationMs ?? 0
        }
        const tokens = tokenTotal({ input, output, cacheRead, cacheWrite }, includeCache)
        const finished = completed + failed
        return {
          id: ws.id,
          name: ws.name,
          agentCount: ws.agentCount ?? 0,
          skillCount: ws.skillCount ?? 0,
          scheduleJobCount: ws.scheduleJobCount ?? 0,
          tokens,
          inputOutput: input + output,
          cache: cacheRead + cacheWrite,
          calls,
          completed,
          failed,
          successRate: finished > 0 ? completed / finished : null,
          durationMs,
        }
      })

      const agents = []
      for (const ws of targetWorkspaces) {
        const agentRows = byWs[ws.id]?.agents?.[agentWindow] ?? []
        for (const ag of agentRows) {
          const tokens = tokenTotal(ag, includeCache)
          const calls = ag.calls ?? 0
          if (tokens <= 0 && calls <= 0) continue
          const input = ag.input ?? 0
          const output = ag.output ?? 0
          const cacheRead = ag.cacheRead ?? 0
          const cacheWrite = ag.cacheWrite ?? 0
          const completed = ag.completed ?? 0
          const failed = ag.failed ?? 0
          const finished = completed + failed
          agents.push({
            key: `${ws.id}:${ag.agentId || ag.agentName}`,
            agentId: ag.agentId,
            agentName: ag.agentName,
            workspaceId: ws.id,
            workspaceName: ws.name,
            tokens,
            inputOutput: input + output,
            cache: cacheRead + cacheWrite,
            calls,
            completed,
            failed,
            successRate: finished > 0 ? completed / finished : null,
            durationMs: ag.durationMs ?? 0,
          })
        }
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
            wsTotals: new Map(),
          }
          prev.input += row.input ?? 0
          prev.output += row.output ?? 0
          prev.cacheRead += row.cacheRead ?? 0
          prev.cacheWrite += row.cacheWrite ?? 0
          prev.calls += row.calls ?? 0
          prev.completed += row.completed ?? 0
          prev.failed += row.failed ?? 0
          prev.durationMs += row.durationMs ?? 0

          const rowTokens = tokenTotal(row, includeCache)
          const wsPrev = prev.wsTotals.get(ws.id) ?? { id: ws.id, name: ws.name, tokens: 0, calls: 0 }
          wsPrev.tokens += rowTokens
          wsPrev.calls += row.calls ?? 0
          prev.wsTotals.set(ws.id, wsPrev)

          userMap.set(mapKey, prev)
        }
      }
      const users = [...userMap.values()].map((item) => {
        const tokens = tokenTotal(item, includeCache)
        const finished = item.completed + item.failed
        let topWorkspace = null
        for (const wsEntry of item.wsTotals.values()) {
          if (topWorkspace === null || wsEntry.tokens > topWorkspace.tokens) topWorkspace = wsEntry
        }
        return {
          userId: item.userId,
          userName: item.userName,
          input: item.input,
          output: item.output,
          cacheRead: item.cacheRead,
          cacheWrite: item.cacheWrite,
          calls: item.calls,
          completed: item.completed,
          failed: item.failed,
          durationMs: item.durationMs,
          tokens,
          inputOutput: item.input + item.output,
          cache: item.cacheRead + item.cacheWrite,
          successRate: finished > 0 ? item.completed / finished : null,
          topWorkspace,
        }
      })

      const userNameById = new Map()
      for (const ws of allWorkspaces) {
        for (const winKey of ['all', '30d', '7d', '1d']) {
          for (const u of byWs[ws.id]?.users?.[winKey] ?? []) {
            if (u?.userId && u?.userName && !userNameById.has(u.userId)) {
              userNameById.set(u.userId, u.userName)
            }
          }
        }
      }
      const resolveUserName = (userId) => (
        userId ? (userNameById.get(userId) ?? userId.slice(0, 8)) : t('triggerScheduled')
      )

      const insightSummary = {
        taskCount: 0,
        completedCount: 0,
        failedCount: 0,
        failedTokens: 0,
        totalDurationMs: 0,
        maxPeakMemoryBytes: 0,
        totalReadBytes: 0,
        totalWriteBytes: 0,
        sources: {
          member: { calls: 0, tokens: 0 },
          scheduled: { calls: 0, tokens: 0 },
          subtask: { calls: 0, tokens: 0 },
        },
      }
      const userAgentRows = []
      const topTaskRows = []

      for (const ws of targetWorkspaces) {
        const slice = byWs[ws.id]?.taskInsights?.[insightWindow]
        if (!slice) continue
        const s = slice.summary ?? {}
        insightSummary.taskCount += s.taskCount ?? 0
        insightSummary.completedCount += s.completedCount ?? 0
        insightSummary.failedCount += s.failedCount ?? 0
        insightSummary.failedTokens += tokenTotal({
          input: s.failedInput ?? 0,
          output: s.failedOutput ?? 0,
          cacheRead: s.failedCacheRead ?? 0,
          cacheWrite: s.failedCacheWrite ?? 0,
        }, includeCache)
        insightSummary.totalDurationMs += s.totalDurationMs ?? 0
        if ((s.maxPeakMemoryBytes ?? 0) > insightSummary.maxPeakMemoryBytes) {
          insightSummary.maxPeakMemoryBytes = s.maxPeakMemoryBytes ?? 0
        }
        insightSummary.totalReadBytes += s.totalReadBytes ?? 0
        insightSummary.totalWriteBytes += s.totalWriteBytes ?? 0
        for (const srcKey of ['member', 'scheduled', 'subtask']) {
          const src = s.sources?.[srcKey]
          if (!src) continue
          insightSummary.sources[srcKey].calls += src.calls ?? 0
          insightSummary.sources[srcKey].tokens += tokenTotal(src, includeCache)
        }

        for (const ua of slice.userAgents ?? []) {
          const tokens = tokenTotal(ua, includeCache)
          if (tokens <= 0 && (ua.calls ?? 0) <= 0) continue
          let primaryModel = ''
          let bestModelVal = -1
          for (const [mName, mStats] of Object.entries(ua.models ?? {})) {
            const val = tokenTotal(mStats, includeCache)
            if (val > bestModelVal) {
              bestModelVal = val
              primaryModel = mName
            }
          }
          const finished = (ua.completed ?? 0) + (ua.failed ?? 0)
          userAgentRows.push({
            key: `${ws.id}:${ua.userId}:${ua.agentId}`,
            userId: ua.userId,
            userName: resolveUserName(ua.userId),
            agentId: ua.agentId,
            agentName: ua.agentName,
            workspaceId: ws.id,
            workspaceName: ws.name,
            calls: ua.calls ?? 0,
            successRate: finished > 0 ? ua.completed / finished : null,
            avgDurationMs: (ua.calls ?? 0) > 0 ? Math.round((ua.durationMs ?? 0) / ua.calls) : 0,
            tokens,
            inputOutput: (ua.input ?? 0) + (ua.output ?? 0),
            cache: (ua.cacheRead ?? 0) + (ua.cacheWrite ?? 0),
            primaryModel,
          })
        }

        for (const task of slice.topTasks ?? []) {
          const tokens = tokenTotal(task, includeCache)
          topTaskRows.push({
            key: `${ws.id}:${task.id}`,
            id: task.id,
            agentName: task.agentName,
            workspaceName: ws.name,
            userName: resolveUserName(task.userId),
            ticketNumber: task.ticketNumber ?? null,
            ticketTitle: task.ticketTitle ?? '',
            status: task.status ?? '',
            triggerSource: task.triggerSource ?? 'member',
            runtimeName: task.runtimeName ?? '',
            primaryModel: task.primaryModel ?? '',
            durationMs: task.durationMs ?? 0,
            peakMemoryBytes: task.peakMemoryBytes ?? 0,
            writeBytes: task.writeBytes ?? 0,
            tokens,
            inputOutput: (task.input ?? 0) + (task.output ?? 0),
            cache: (task.cacheRead ?? 0) + (task.cacheWrite ?? 0),
          })
        }
      }

      userAgentRows.sort((a, b) => b.tokens - a.tokens)
      topTaskRows.sort((a, b) => b.tokens - a.tokens)

      const agentCallerMap = new Map()
      if (agentWindow !== 'all') {
        for (const ws of targetWorkspaces) {
          const slice = byWs[ws.id]?.taskInsights?.[agentWindow]
          if (!slice) continue
          for (const ua of slice.userAgents ?? []) {
            const tokens = tokenTotal(ua, includeCache)
            if ((ua.calls ?? 0) <= 0 && tokens <= 0) continue
            const mapKey = `${ws.id}:${ua.agentId}`
            const entry = agentCallerMap.get(mapKey) ?? {
              memberCalls: 0,
              scheduledCalls: 0,
              topCallerName: '',
              topCallerTokens: -1,
            }
            if (ua.triggerSource === 'scheduled') entry.scheduledCalls += ua.calls ?? 0
            else entry.memberCalls += ua.calls ?? 0
            if (ua.userId && tokens > entry.topCallerTokens) {
              entry.topCallerTokens = tokens
              entry.topCallerName = resolveUserName(ua.userId)
            }
            agentCallerMap.set(mapKey, entry)
          }
        }
      }

      return {
        kpi,
        bars,
        legend,
        dailySeries,
        hasDailyModels,
        hourlySeries,
        hasHourly,
        heatmap: {
          cells,
          totalCalls90d,
          totalTokens90d,
          peakTokens90d,
          peakCalls90d,
          activeDays90d,
          rangeLabel: `${shortMd(formatIsoDate(startDate))}–${shortMd(formatIsoDate(endDate))}`,
        },
        workspaceRankings,
        agents,
        users,
        agentCallerMap,
        insights: {
          summary: insightSummary,
          userAgents: userAgentRows.slice(0, 10),
          topTasks: topTaskRows.slice(0, 10),
        },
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

    function renderOverviewGuard(overview, overviewLoading, overviewError, onRetry, t) {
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

      return null
    }

    function OverviewTab({
      overview, overviewLoading, overviewError, onRetry,
      workspaceFilter, includeCache,
      heatmapMetric, setHeatmapMetric,
      t,
    }) {
      const [usageWindow, setUsageWindow] = React.useState('30d')
      const [inspectedDay, setInspectedDay] = React.useState(null)
      const [inspectedDailyBar, setInspectedDailyBar] = React.useState(null)
      const [inspectedHourBar, setInspectedHourBar] = React.useState(null)
      const [inspectedModelBar, setInspectedModelBar] = React.useState(null)

      const guard = renderOverviewGuard(overview, overviewLoading, overviewError, onRetry, t)
      if (guard !== null) return guard

      const data = aggregateOverview(overview, workspaceFilter, includeCache, usageWindow, '30d', '30d', '30d', t)
      const selectedSummary = data.bars.find((b) => b.key === usageWindow) ?? data.bars[2]
      const isToday = usageWindow === '1d'
      const useHourly = isToday && data.hasHourly
      const windowDays = isToday ? 1 : usageWindow === '7d' ? 7 : 30
      const dailyAvg = selectedSummary.total / windowDays
      const hourlyAvg = selectedSummary.total / 24

      const hourlyPlotMax = Math.max(1, ...data.hourlySeries.map((item) => item.tokens))
      const todayModelPlotMax = Math.max(1, ...selectedSummary.segments.map((s) => s.tokens))
      const dailyPlotMax = Math.max(1, ...data.dailySeries.map((d) => d.tokens))
      const plotMax = useHourly ? hourlyPlotMax : (isToday ? todayModelPlotMax : dailyPlotMax)
      const yTicks = [plotMax, plotMax * 0.75, plotMax * 0.5, plotMax * 0.25, 0]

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

      const activeDay = inspectedDay === null
        ? null
        : data.heatmap.cells.find((c) => !c.pad && c.key === inspectedDay) ?? null
      const activeDailyBar = inspectedDailyBar === null
        ? null
        : data.dailySeries.find((d) => d.key === inspectedDailyBar) ?? null
      const activeHourBar = inspectedHourBar === null
        ? null
        : data.hourlySeries.find((item) => item.key === inspectedHourBar) ?? null
      const activeModelBar = inspectedModelBar === null
        ? null
        : selectedSummary.segments.find((s) => s.name === inspectedModelBar) ?? null

      return h('div', { className: 'mopheus-shell', style: { margin: 0 } },
        data.kpi.partial
          ? h('div', { className: 'mopheus-card', role: 'status' },
              h('p', { className: 'mopheus-warn' }, t('partialWarning')),
            )
          : null,

        overview?.taskSync?.syncing === true
          ? h('div', { className: 'mopheus-card', role: 'status' },
              h('p', { className: 'mopheus-muted' },
                t('taskSyncBanner').replace('{count}', String(overview.taskSync.cachedTasks ?? 0)),
              ),
            )
          : null,

        h('div', { className: 'mopheus-kpi-grid' },
          h('div', { className: 'mopheus-kpi-card', 'data-tone': 'blue' },
            h('div', { className: 'mopheus-kpi-label' }, t('kpiWorkspaces')),
            h('div', { className: 'mopheus-kpi-value' }, data.kpi.workspaceCount.toLocaleString()),
            h('div', { className: 'mopheus-kpi-sub' }, t('kpiWorkspacesSub')),
          ),
          h('div', { className: 'mopheus-kpi-card', 'data-tone': 'violet' },
            h('div', { className: 'mopheus-kpi-label' }, t('kpiAgents')),
            h('div', { className: 'mopheus-kpi-value' }, data.kpi.agentCount.toLocaleString()),
            h('div', { className: 'mopheus-kpi-sub' }, t('kpiAgentsSub')),
          ),
          h('div', { className: 'mopheus-kpi-card', 'data-tone': 'emerald' },
            h('div', { className: 'mopheus-kpi-label' }, t('kpiSkills')),
            h('div', { className: 'mopheus-kpi-value' }, data.kpi.skillCount.toLocaleString()),
            h('div', { className: 'mopheus-kpi-sub' }, t('kpiSkillsSub')),
          ),
          h('div', { className: 'mopheus-kpi-card', 'data-tone': 'amber' },
            h('div', { className: 'mopheus-kpi-label' }, t('kpiScheduleJobs')),
            h('div', { className: 'mopheus-kpi-value' }, data.kpi.scheduleJobCount.toLocaleString()),
            h('div', { className: 'mopheus-kpi-sub' },
              `${data.kpi.activeScheduleJobCount} / ${data.kpi.scheduleJobCount} ${t('kpiActiveOfTotal')}`
              + (data.kpi.otherJobCount > 0 ? ` · +${data.kpi.otherJobCount} ${t('kpiOtherJobs')}` : ''),
            ),
          ),
        ),

        h('section', { className: 'mopheus-card' },
          h('div', { className: 'mopheus-card-head' },
            h('h2', { className: 'mopheus-card-title' }, t('usageCardTitle')),
            h('div', { className: 'mopheus-seg', role: 'group' },
              ['1d', '7d', '30d'].map((winKey) => h('button', {
                key: winKey,
                type: 'button',
                className: 'mopheus-seg-btn',
                'aria-pressed': usageWindow === winKey,
                onClick: () => setUsageWindow(winKey),
              }, t(winKey === '1d' ? 'win1d' : winKey === '7d' ? 'win7d' : 'win30d'))),
            ),
          ),

          h('div', { className: 'mopheus-usage-top' },
            h('div', { className: 'mopheus-usage-stat' },
              h('span', { className: 'mopheus-label' }, `${selectedSummary.label} · ${t('selectedWindowUsage')}`),
              h('div', { className: 'mopheus-usage-hero' },
                h('span', { className: 'mopheus-usage-num mopheus-num', title: selectedSummary.total.toLocaleString() }, formatCompact(selectedSummary.total)),
                h('span', { className: 'mopheus-usage-unit' }, 'Token'),
              ),
              h('span', { className: 'mopheus-card-sub mopheus-num' },
                `${t('tokenSplitDirect')}: ${formatCompact(selectedSummary.inputOutput)} · ${t('tokenSplitCache')}: ${formatCompact(selectedSummary.cache)}`,
              ),
            ),
            h('div', { className: 'mopheus-usage-stat' },
              h('div', { className: 'mopheus-cache-row' },
                h('span', { className: 'mopheus-label' }, t('cacheHitRate')),
                h('span', { className: 'mopheus-cache-pct mopheus-num' }, `${selectedSummary.cacheHitRate.toFixed(1)}%`),
              ),
              h('div', { className: 'mopheus-progress-track' },
                h('div', {
                  className: 'mopheus-progress-fill',
                  style: { width: `${Math.min(100, Math.max(0, selectedSummary.cacheHitRate)).toFixed(1)}%` },
                }),
              ),
              h('span', { className: 'mopheus-card-sub' }, t('cacheHitSub')),
            ),
          ),

          h('div', { className: 'mopheus-usage-split' },
            h('div', { className: 'mopheus-usage-col' },
              h('div', { className: 'mopheus-pane-head' },
                h('div', null,
                  h('strong', null,
                    useHourly ? t('trendTitleHourly') : (isToday ? t('trendTitleTodayModels') : t('trendModeDaily')),
                  ),
                  h('p', { className: 'mopheus-card-sub' },
                    useHourly
                      ? t('hourlyChartNote')
                      : (isToday
                        ? t('todayHourlyNote')
                        : (data.hasDailyModels ? t('dailyModelsChartNote') : t('dailyChartNote'))),
                  ),
                ),
                h('div', { className: 'mopheus-pane-stats' },
                  h('span', null, h('strong', null, formatCompact(selectedSummary.total)), ` ${t('trendTotal')}`),
                  h('span', null, '|'),
                  useHourly
                    ? h('span', null, h('strong', null, formatCompact(hourlyAvg)), ` ${t('trendHourlyAvg')}`)
                    : isToday
                      ? h('span', null, h('strong', null, String(selectedSummary.segments.length)), ` ${t('modelsUnit')}`)
                      : h('span', null, h('strong', null, formatCompact(dailyAvg)), ` ${t('trendDailyAvg')}`),
                ),
              ),

              useHourly || (!isToday && data.hasDailyModels)
                ? (data.legend.length > 0
                    ? h('div', { className: 'mopheus-legend' },
                        data.legend.map((item) => h('div', { key: item.name, className: 'mopheus-legend-item' },
                          h('span', { className: 'mopheus-swatch', style: { background: item.color } }),
                          h('span', null, item.name),
                        )),
                      )
                    : null)
                : isToday
                  ? (selectedSummary.segments.length > 0
                      ? h('div', { className: 'mopheus-legend' },
                          selectedSummary.segments.map((item) => h('div', { key: item.name, className: 'mopheus-legend-item' },
                            h('span', { className: 'mopheus-swatch', style: { background: item.color } }),
                            h('span', null, item.name),
                          )),
                        )
                      : null)
                  : h('div', { className: 'mopheus-legend' },
                      h('div', { className: 'mopheus-legend-item' },
                        h('span', { className: 'mopheus-swatch', style: { background: MODEL_COLORS[0] } }),
                        h('span', null, t('tokenSplitDirect')),
                      ),
                      includeCache
                        ? h('div', { className: 'mopheus-legend-item' },
                            h('span', { className: 'mopheus-swatch', style: { background: MODEL_COLORS[2] } }),
                            h('span', null, t('tokenSplitCache')),
                          )
                        : null,
                    ),

              h('div', { className: 'mopheus-plot-box' },
                h('div', { className: 'mopheus-yaxis', 'aria-hidden': 'true' },
                  yTicks.map((tick, idx) => h('span', { key: idx }, tick === 0 ? '0' : formatCompact(tick))),
                ),
                h('div', { className: 'mopheus-plot-area' },
                  h('div', { className: 'mopheus-plot-grid' },
                    [0, 25, 50, 75].map((pct) => h('div', {
                      key: pct,
                      className: 'mopheus-gridline',
                      style: { top: `${pct}%` },
                    })),
                    useHourly
                      ? data.hourlySeries.map((hr) => {
                          const totalH = hr.tokens > 0 ? Math.max(4, Math.round((hr.tokens / plotMax) * 144)) : 0
                          return h('button', {
                            key: hr.key,
                            type: 'button',
                            className: 'mopheus-bar-btn',
                            'aria-pressed': activeHourBar?.key === hr.key,
                            onClick: () => setInspectedHourBar(hr.key),
                            onMouseEnter: () => setInspectedHourBar(hr.key),
                            title: `${hr.label}: ${hr.tokens.toLocaleString()} Tokens (${hr.calls} ${t('heatmapCallsUnit')})`,
                          },
                            h('div', { className: 'mopheus-bar-col', style: { height: `${totalH}px` } },
                              hr.segments.length > 0
                                ? hr.segments.map((seg) => h('div', {
                                    key: seg.name,
                                    className: 'mopheus-bar-seg',
                                    style: {
                                      height: `${Math.max(2, Math.round((seg.tokens / Math.max(1, hr.tokens)) * totalH))}px`,
                                      background: seg.color,
                                    },
                                  }))
                                : null,
                            ),
                          )
                        })
                      : isToday
                        ? selectedSummary.segments.map((seg) => {
                            const totalH = seg.tokens > 0 ? Math.max(6, Math.round((seg.tokens / plotMax) * 144)) : 0
                            return h('button', {
                              key: seg.name,
                              type: 'button',
                              className: 'mopheus-bar-btn',
                              'aria-pressed': activeModelBar?.name === seg.name,
                              onClick: () => setInspectedModelBar(seg.name),
                              onMouseEnter: () => setInspectedModelBar(seg.name),
                              title: `${seg.name}: ${seg.tokens.toLocaleString()} (${seg.pct.toFixed(1)}%)`,
                            },
                              h('div', { className: 'mopheus-bar-col', style: { height: `${totalH}px` } },
                                h('div', {
                                  className: 'mopheus-bar-seg',
                                  style: { height: `${totalH}px`, background: seg.color },
                                }),
                              ),
                            )
                          })
                        : data.dailySeries.map((day) => {
                            const totalH = day.tokens > 0 ? Math.max(4, Math.round((day.tokens / plotMax) * 144)) : 0
                            const modelSegs = Array.isArray(day.segments) && day.segments.length > 0 ? day.segments : null
                            const segTotal = modelSegs ? modelSegs.reduce((sum, s) => sum + s.tokens, 0) : 0
                            const directH = day.tokens > 0 ? Math.round((day.inputOutput / day.tokens) * totalH) : 0
                            const cacheH = includeCache ? Math.max(0, totalH - directH) : 0
                            return h('button', {
                              key: day.key,
                              type: 'button',
                              className: 'mopheus-bar-btn',
                              'aria-pressed': activeDailyBar?.key === day.key,
                              onClick: () => setInspectedDailyBar(day.key),
                              onMouseEnter: () => setInspectedDailyBar(day.key),
                              title: `${day.date}: ${day.tokens.toLocaleString()} Tokens (${day.calls} ${t('heatmapCallsUnit')})`,
                            },
                              h('div', { className: 'mopheus-bar-col', style: { height: `${totalH}px` } },
                                modelSegs !== null
                                  ? modelSegs.map((seg) => h('div', {
                                      key: seg.name,
                                      className: 'mopheus-bar-seg',
                                      style: {
                                        height: `${Math.max(2, Math.round((seg.tokens / Math.max(1, segTotal)) * totalH))}px`,
                                        background: seg.color,
                                      },
                                    }))
                                  : [
                                      h('div', { key: 'direct', className: 'mopheus-bar-seg', style: { height: `${directH}px`, background: MODEL_COLORS[0] } }),
                                      cacheH > 0
                                        ? h('div', { key: 'cache', className: 'mopheus-bar-seg', style: { height: `${cacheH}px`, background: MODEL_COLORS[2] } })
                                        : null,
                                    ],
                              ),
                            )
                          }),
                  ),
                  useHourly
                    ? h('div', { className: 'mopheus-xaxis' },
                        data.hourlySeries.map((hr) => h('span', {
                          key: hr.key,
                          className: 'mopheus-xlabel',
                          'data-align': hr.hour === 0 ? 'start' : undefined,
                        }, hr.hour % 2 === 0 ? h('span', { className: 'mopheus-xlabel-text' }, hr.label) : null)),
                      )
                    : isToday
                      ? (selectedSummary.segments.length > 0
                          ? h('div', { className: 'mopheus-xaxis mopheus-xaxis-models' },
                              selectedSummary.segments.map((seg) => h('span', { key: seg.name, className: 'mopheus-xlabel' },
                                h('span', { className: 'mopheus-xlabel-model', title: seg.name }, seg.name),
                              )),
                            )
                          : null)
                      : h('div', { className: 'mopheus-xaxis' },
                          data.dailySeries.map((day, idx) => {
                            const len = data.dailySeries.length
                            const step = len <= 7 ? 1 : len <= 14 ? 2 : 4
                            const show = len <= 7 || (idx % step === 0 && (len - 1 - idx >= 2 || idx === len - 1))
                            const align = idx === 0 ? 'start' : idx === len - 1 ? 'end' : undefined
                            return h('span', { key: day.key, className: 'mopheus-xlabel', 'data-align': align },
                              show ? h('span', { className: 'mopheus-xlabel-text' }, shortMd(day.date)) : null,
                            )
                          }),
                        ),
                ),
              ),

              useHourly && activeHourBar !== null
                ? h('div', { className: 'mopheus-inspector' },
                    h('div', { className: 'mopheus-breakdown-row' },
                      h('strong', { className: 'mopheus-num' }, `${activeHourBar.label}–${String(activeHourBar.hour).padStart(2, '0')}:59`),
                      h('span', { className: 'mopheus-num' },
                        `${formatCompact(activeHourBar.tokens)} Tokens (${t('tokenSplitDirect')} ${formatCompact(activeHourBar.inputOutput)}) · ${activeHourBar.calls} ${t('heatmapCallsUnit')}`,
                      ),
                    ),
                    activeHourBar.segments.map((seg) => h('div', { key: seg.name, className: 'mopheus-breakdown-row' },
                      h('span', { className: 'mopheus-legend-item' },
                        h('span', { className: 'mopheus-swatch', style: { background: seg.color } }),
                        h('span', null, seg.name),
                      ),
                      h('span', { className: 'mopheus-num' }, `${formatCompact(seg.tokens)} (${seg.pct.toFixed(1)}%)`),
                    )),
                  )
                : !isToday && activeDailyBar !== null
                  ? h('div', { className: 'mopheus-inspector' },
                      h('div', { className: 'mopheus-breakdown-row' },
                        h('strong', { className: 'mopheus-num' }, activeDailyBar.date),
                        h('span', { className: 'mopheus-num' },
                          `${formatCompact(activeDailyBar.tokens)} Tokens (${t('tokenSplitDirect')} ${formatCompact(activeDailyBar.inputOutput)}) · ${activeDailyBar.calls} ${t('heatmapCallsUnit')}`,
                        ),
                      ),
                    )
                  : (isToday && !useHourly && activeModelBar !== null
                      ? h('div', { className: 'mopheus-inspector' },
                          h('div', { className: 'mopheus-breakdown-row' },
                            h('span', { className: 'mopheus-legend-item' },
                              h('span', { className: 'mopheus-swatch', style: { background: activeModelBar.color } }),
                              h('strong', null, activeModelBar.name),
                            ),
                            h('span', { className: 'mopheus-num' },
                              `${formatCompact(activeModelBar.tokens)} (${activeModelBar.pct.toFixed(1)}%) · ${t('tokenSplitDirect')} ${formatCompact(activeModelBar.inputOutput)}`,
                            ),
                          ),
                        )
                      : null),

              h('div', { className: 'mopheus-inspector' },
                h('strong', null, `${selectedSummary.label} · ${t('modelBreakdown')}：${selectedSummary.total.toLocaleString()}`),
                selectedSummary.segments.length === 0
                  ? h('span', { className: 'mopheus-muted' }, t('noTokenData'))
                  : selectedSummary.segments.map((seg) => h('div', { key: seg.name, className: 'mopheus-breakdown-row' },
                      h('span', { className: 'mopheus-legend-item' },
                        h('span', { className: 'mopheus-swatch', style: { background: seg.color } }),
                        h('span', null, seg.name),
                      ),
                      h('span', { className: 'mopheus-num' }, `${formatCompact(seg.tokens)} (${seg.pct.toFixed(1)}%)`),
                    )),
              ),
            ),

            h('div', { className: 'mopheus-usage-col' },
              h('div', { className: 'mopheus-pane-head' },
                h('div', null,
                  h('strong', null, t('heatmapTitle')),
                  h('p', { className: 'mopheus-card-sub' }, t('heatmapNote')),
                ),
                h('div', { className: 'mopheus-row' },
                  h('span', { className: 'mopheus-card-sub mopheus-num' }, data.heatmap.rangeLabel),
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
              ),

              h('div', { className: 'mopheus-heatmap-wrap' },
                h('div', { className: 'mopheus-heatmap-months-row' },
                  h('span', { 'aria-hidden': 'true' }),
                  h('div', {
                    className: 'mopheus-heatmap-months',
                    style: { gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))` },
                  }, monthColumns.map((label, idx) => h('span', { key: idx, className: 'mopheus-heatmap-month' }, label))),
                ),
                h('div', { className: 'mopheus-heatmap-body' },
                  h('div', { className: 'mopheus-heatmap-days' },
                    h('span', { className: 'mopheus-heatmap-daylabel' }, t('weekdaysMon')),
                    h('span', { className: 'mopheus-heatmap-daylabel' }, t('weekdaysTue')),
                    h('span', { className: 'mopheus-heatmap-daylabel' }, t('weekdaysWed')),
                    h('span', { className: 'mopheus-heatmap-daylabel' }, t('weekdaysThu')),
                    h('span', { className: 'mopheus-heatmap-daylabel' }, t('weekdaysFri')),
                    h('span', { className: 'mopheus-heatmap-daylabel' }, t('weekdaysSat')),
                    h('span', { className: 'mopheus-heatmap-daylabel' }, t('weekdaysSun')),
                  ),
                  h('div', {
                    className: 'mopheus-heatmap-grid',
                    style: { gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))` },
                  },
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

              h('div', { className: 'mopheus-heatmap-foot' },
                h('div', { className: 'mopheus-scale' },
                  h('span', null, t('heatmapLess')),
                  [0, 1, 2, 3, 4].map((lvl) => h('span', {
                    key: lvl,
                    className: 'mopheus-scale-cell',
                    'data-level': String(lvl),
                    'aria-hidden': 'true',
                  })),
                  h('span', null, t('heatmapMore')),
                ),
              ),

              h('div', { className: 'mopheus-heat-summary' },
                h('span', { className: 'mopheus-card-sub' }, t('heatmapSummaryTitle')),
                h('div', { className: 'mopheus-heat-kpis' },
                  h('div', null,
                    h('div', { className: 'mopheus-heat-kpi-val mopheus-num' }, formatCompact(data.heatmap.totalTokens90d)),
                    h('div', { className: 'mopheus-heat-kpi-label' }, t('heatmapTotalTokens')),
                  ),
                  h('div', null,
                    h('div', { className: 'mopheus-heat-kpi-val mopheus-num' },
                      heatmapMetric === 'calls'
                        ? `${data.heatmap.peakCalls90d.toLocaleString()} ${t('heatmapCallsUnit')}`
                        : formatCompact(data.heatmap.peakTokens90d),
                    ),
                    h('div', { className: 'mopheus-heat-kpi-label' }, t('heatmapPeakDay')),
                  ),
                  h('div', null,
                    h('div', { className: 'mopheus-heat-kpi-val mopheus-num' }, String(data.heatmap.activeDays90d)),
                    h('div', { className: 'mopheus-heat-kpi-label' }, t('heatmapActiveDays')),
                  ),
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
      )
    }

    function LeaderboardTab({
      overview, overviewLoading, overviewError, onRetry,
      workspaceFilter, setWorkspaceFilter, includeCache,
      userWindow, setUserWindow,
      t,
    }) {
      const [wsWindow, setWsWindow] = React.useState('30d')
      const [wsSortKey, setWsSortKey] = React.useState('tokens')
      const [wsSortDir, setWsSortDir] = React.useState('desc')
      const [agentWindow, setAgentWindow] = React.useState('30d')
      const [agentSortKey, setAgentSortKey] = React.useState('tokens')
      const [agentSortDir, setAgentSortDir] = React.useState('desc')
      const [sortKey, setSortKey] = React.useState('tokens')
      const [sortDir, setSortDir] = React.useState('desc')
      const [insightWindow, setInsightWindow] = React.useState('30d')

      const guard = renderOverviewGuard(overview, overviewLoading, overviewError, onRetry, t)
      if (guard !== null) return guard

      const data = aggregateOverview(overview, workspaceFilter, includeCache, '30d', wsWindow, agentWindow, userWindow, t, insightWindow)

      const toggleWsSort = (key) => {
        if (wsSortKey === key) setWsSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
        else {
          setWsSortKey(key)
          setWsSortDir('desc')
        }
      }

      const sortedWorkspaces = [...data.workspaceRankings].sort((a, b) => {
        const av = a[wsSortKey] ?? -1
        const bv = b[wsSortKey] ?? -1
        return wsSortDir === 'desc' ? bv - av : av - bv
      })
      const maxWsTokens = Math.max(1, ...sortedWorkspaces.map((w) => w.tokens))

      const toggleAgentSort = (key) => {
        if (agentSortKey === key) setAgentSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
        else {
          setAgentSortKey(key)
          setAgentSortDir('desc')
        }
      }

      const sortedAgents = [...data.agents].sort((a, b) => {
        const av = a[agentSortKey] ?? -1
        const bv = b[agentSortKey] ?? -1
        return agentSortDir === 'desc' ? bv - av : av - bv
      })
      const topAgents = sortedAgents.slice(0, 10)
      const maxAgentTokens = Math.max(1, ...sortedAgents.map((a) => a.tokens))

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
      const topUsers = sortedUsers.slice(0, 10)
      const maxUserTokens = Math.max(1, ...sortedUsers.map((u) => u.tokens))
      const maxUserAgentTokens = Math.max(1, ...data.insights.userAgents.map((ua) => ua.tokens))
      const insightSum = data.insights.summary
      const insightTotalTokens = insightSum.sources.member.tokens + insightSum.sources.scheduled.tokens + insightSum.sources.subtask.tokens
      const insightAvgDurationMs = insightSum.taskCount > 0 ? Math.round(insightSum.totalDurationMs / insightSum.taskCount) : 0
      const insightFailPct = insightTotalTokens > 0 ? (insightSum.failedTokens / insightTotalTokens) * 100 : 0

      const renderWindowSwitch = (activeWin, onChange) => h('div', { className: 'mopheus-seg', role: 'group' },
        [
          ['1d', 'win1d'],
          ['7d', 'win7d'],
          ['30d', 'win30d'],
          ['all', 'winAll'],
        ].map(([winKey, labelKey]) => h('button', {
          key: winKey,
          type: 'button',
          className: 'mopheus-seg-btn',
          'aria-pressed': activeWin === winKey,
          onClick: () => onChange(winKey),
        }, t(labelKey))),
      )

      return h('div', { className: 'mopheus-shell', style: { margin: 0 } },
        data.kpi.partial
          ? h('div', { className: 'mopheus-card', role: 'status' },
              h('p', { className: 'mopheus-warn' }, t('partialWarning')),
            )
          : null,

        overview?.taskSync?.syncing === true
          ? h('div', { className: 'mopheus-card', role: 'status' },
              h('p', { className: 'mopheus-muted' },
                t('taskSyncBanner').replace('{count}', String(overview.taskSync.cachedTasks ?? 0)),
              ),
            )
          : null,

        h('section', { className: 'mopheus-card' },
          h('div', { className: 'mopheus-card-head' },
            h('div', { className: 'mopheus-row' },
              h('h2', { className: 'mopheus-card-title' }, t('wsLeaderboardTitle')),
              h('span', { className: 'mopheus-card-sub mopheus-num' }, String(sortedWorkspaces.length)),
            ),
            h('div', { className: 'mopheus-user-controls' },
              renderWindowSwitch(wsWindow, setWsWindow),
              h('div', { className: 'mopheus-seg', role: 'group' },
                [
                  ['tokens', 'colTokens'],
                  ['calls', 'colCalls'],
                  ['successRate', 'colSuccessRate'],
                  ['durationMs', 'colDuration'],
                  ['agentCount', 'colAgents'],
                ].map(([key, labelKey]) => h('button', {
                  key,
                  type: 'button',
                  className: 'mopheus-seg-btn',
                  'aria-pressed': wsSortKey === key,
                  onClick: () => toggleWsSort(key),
                }, t(labelKey), wsSortKey === key ? ` ${t(wsSortDir === 'desc' ? 'sortDesc' : 'sortAsc')}` : '')),
              ),
            ),
          ),
          sortedWorkspaces.length === 0
            ? h('p', { className: 'mopheus-muted' }, t('wsLeaderboardEmpty'))
            : h('div', { className: 'mopheus-user-grid' },
                sortedWorkspaces.map((ws, idx) => h('button', {
                  key: ws.id,
                  type: 'button',
                  className: 'mopheus-user-card mopheus-ws-card',
                  'data-selected': workspaceFilter === ws.id ? 'true' : 'false',
                  onClick: () => setWorkspaceFilter(workspaceFilter === ws.id ? '__all__' : ws.id),
                },
                  h('div', { className: 'mopheus-user-head' },
                    h('div', { className: 'mopheus-user-id' },
                      h('span', { className: idx < 3 ? `mopheus-rank mopheus-rank-${idx + 1}` : 'mopheus-rank' }, `#${idx + 1}`),
                      h('span', { className: 'mopheus-user-name', title: ws.name }, ws.name),
                      workspaceFilter === ws.id
                        ? h('span', { className: 'mopheus-ws-badge' }, t('wsSelectedBadge'))
                        : null,
                    ),
                    h('span', { className: 'mopheus-user-tokens mopheus-num', title: ws.tokens.toLocaleString() }, formatCompact(ws.tokens)),
                  ),
                  h('div', { className: 'mopheus-token-bar-bg' },
                    h('div', {
                      className: 'mopheus-token-bar-fill',
                      style: { width: `${ws.tokens > 0 ? Math.max(4, Math.round((ws.tokens / maxWsTokens) * 100)) : 0}%` },
                    }),
                  ),
                  h('div', { className: 'mopheus-user-stats' },
                    h('div', { className: 'mopheus-mini-stat' },
                      h('span', { className: 'mopheus-mini-label' }, t('colCalls')),
                      h('span', { className: 'mopheus-mini-value' }, ws.calls.toLocaleString()),
                    ),
                    h('div', { className: 'mopheus-mini-stat' },
                      h('span', { className: 'mopheus-mini-label' }, t('colSuccessRate')),
                      h('span', { className: 'mopheus-mini-value' },
                        ws.successRate === null ? '—' : `${(ws.successRate * 100).toFixed(1)}%`,
                      ),
                    ),
                    h('div', { className: 'mopheus-mini-stat' },
                      h('span', { className: 'mopheus-mini-label' }, t('colDuration')),
                      h('span', { className: 'mopheus-mini-value' }, formatDuration(ws.durationMs)),
                    ),
                  ),
                  h('div', { className: 'mopheus-user-split' },
                    h('span', null, `${ws.agentCount} ${t('colAgents')} · ${ws.skillCount} ${t('wsSkillsUnit')} · ${ws.scheduleJobCount} ${t('wsJobsUnit')}`),
                    h('span', null, `${t('tokenSplitCache')}: ${formatCompact(ws.cache)}`),
                  ),
                )),
              ),
        ),

        h('section', { className: 'mopheus-card' },
          h('div', { className: 'mopheus-card-head' },
            h('div', { className: 'mopheus-row' },
              h('h2', { className: 'mopheus-card-title' }, t('agentLeaderboardTitle')),
              h('span', { className: 'mopheus-card-sub mopheus-num' },
                sortedAgents.length > 10 ? `Top 10 / ${sortedAgents.length}` : String(sortedAgents.length),
              ),
            ),
            h('div', { className: 'mopheus-user-controls' },
              renderWindowSwitch(agentWindow, setAgentWindow),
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
                  'aria-pressed': agentSortKey === key,
                  onClick: () => toggleAgentSort(key),
                }, t(labelKey), agentSortKey === key ? ` ${t(agentSortDir === 'desc' ? 'sortDesc' : 'sortAsc')}` : '')),
              ),
            ),
          ),
          topAgents.length === 0
            ? h('p', { className: 'mopheus-muted' }, t('agentLeaderboardEmpty'))
            : h('div', { className: 'mopheus-user-grid' },
                topAgents.map((ag, idx) => h('article', {
                  key: ag.key,
                  className: 'mopheus-user-card',
                },
                  h('div', { className: 'mopheus-user-head mopheus-agent-head' },
                    h('div', { className: 'mopheus-user-id' },
                      h('span', { className: idx < 3 ? `mopheus-rank mopheus-rank-${idx + 1}` : 'mopheus-rank' }, `#${idx + 1}`),
                      h('span', { className: 'mopheus-agent-name', title: ag.agentName }, ag.agentName),
                    ),
                    h('span', { className: 'mopheus-user-tokens mopheus-num', title: ag.tokens.toLocaleString() }, formatCompact(ag.tokens)),
                  ),
                  h('div', { className: 'mopheus-token-bar-bg' },
                    h('div', {
                      className: 'mopheus-token-bar-fill',
                      style: { width: `${Math.max(4, Math.round((ag.tokens / maxAgentTokens) * 100))}%` },
                    }),
                  ),
                  h('div', { className: 'mopheus-user-stats' },
                    h('div', { className: 'mopheus-mini-stat' },
                      h('span', { className: 'mopheus-mini-label' }, t('colCalls')),
                      h('span', { className: 'mopheus-mini-value' }, ag.calls.toLocaleString()),
                    ),
                    h('div', { className: 'mopheus-mini-stat' },
                      h('span', { className: 'mopheus-mini-label' }, t('colSuccessRate')),
                      h('span', { className: 'mopheus-mini-value' },
                        ag.successRate === null ? '—' : `${(ag.successRate * 100).toFixed(1)}%`,
                      ),
                    ),
                    h('div', { className: 'mopheus-mini-stat' },
                      h('span', { className: 'mopheus-mini-label' }, t('colDuration')),
                      h('span', { className: 'mopheus-mini-value' }, formatDuration(ag.durationMs)),
                    ),
                  ),
                  h('div', { className: 'mopheus-user-split' },
                    h('span', null, `${t('tokenSplitDirect')}: ${formatCompact(ag.inputOutput)}`),
                    h('span', null, `${t('tokenSplitCache')}: ${formatCompact(ag.cache)}`),
                  ),
                  h('div', { className: 'mopheus-user-attrib' },
                    h('div', { className: 'mopheus-attrib-item' },
                      h('div', { className: 'mopheus-attrib-head' },
                        h('span', { className: 'mopheus-attrib-label' }, t('agentWorkspaceTag')),
                        h('span', { className: 'mopheus-attrib-name' }, ag.workspaceName),
                      ),
                    ),
                    (() => {
                      const caller = data.agentCallerMap.get(ag.key)
                      if (!caller) return null
                      return h('div', { className: 'mopheus-attrib-item' },
                        h('div', { className: 'mopheus-attrib-head' },
                          h('span', { className: 'mopheus-attrib-label' }, t('agentCallersLabel')),
                          caller.topCallerName
                            ? h('span', { className: 'mopheus-attrib-tag' }, `${caller.topCallerName} (${formatCompact(caller.topCallerTokens)})`)
                            : null,
                        ),
                        h('div', { className: 'mopheus-attrib-name' },
                          `${t('triggerMember')} ${caller.memberCalls} · ${t('triggerScheduled')} ${caller.scheduledCalls}`,
                        ),
                      )
                    })(),
                  ),
                )),
              ),
        ),

        h('section', { className: 'mopheus-card' },
          h('div', { className: 'mopheus-card-head' },
            h('div', { className: 'mopheus-row' },
              h('h2', { className: 'mopheus-card-title' }, t('leaderboardTitle')),
              h('span', { className: 'mopheus-card-sub mopheus-num' },
                sortedUsers.length > 10 ? `Top 10 / ${sortedUsers.length}` : String(sortedUsers.length),
              ),
            ),
            h('div', { className: 'mopheus-user-controls' },
              renderWindowSwitch(userWindow, setUserWindow),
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
          topUsers.length === 0
            ? h('p', { className: 'mopheus-muted' }, t('leaderboardEmpty'))
            : h('div', { className: 'mopheus-user-grid' },
                topUsers.map((user, idx) => h('article', {
                  key: user.userId || user.userName,
                  className: 'mopheus-user-card',
                },
                  h('div', { className: 'mopheus-user-head' },
                    h('div', { className: 'mopheus-user-id' },
                      h('span', { className: idx < 3 ? `mopheus-rank mopheus-rank-${idx + 1}` : 'mopheus-rank' }, `#${idx + 1}`),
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
                  user.topWorkspace !== null
                    ? h('div', { className: 'mopheus-user-attrib' },
                        h('div', {
                          className: 'mopheus-attrib-item',
                          title: `${user.topWorkspace.name}: ${user.topWorkspace.tokens.toLocaleString()} Tokens`,
                        },
                          h('div', { className: 'mopheus-attrib-head' },
                            h('span', { className: 'mopheus-attrib-label' }, t('topWorkspaceLabel')),
                            h('span', { className: 'mopheus-attrib-tag mopheus-num' }, formatCompact(user.topWorkspace.tokens)),
                          ),
                          h('div', { className: 'mopheus-attrib-name' }, user.topWorkspace.name),
                        ),
                      )
                    : null,
                )),
              ),
        ),

        h('section', { className: 'mopheus-card' },
          h('div', { className: 'mopheus-card-head' },
            h('div', null,
              h('h2', { className: 'mopheus-card-title' }, t('taskInsightsTitle')),
              h('p', { className: 'mopheus-card-sub' }, t('taskInsightsSub').replace('{count}', insightSum.taskCount.toLocaleString())),
            ),
            h('div', { className: 'mopheus-seg', role: 'group' },
              [
                ['1d', 'win1d'],
                ['7d', 'win7d'],
                ['30d', 'win30d'],
              ].map(([winKey, labelKey]) => h('button', {
                key: winKey,
                type: 'button',
                className: 'mopheus-seg-btn',
                'aria-pressed': insightWindow === winKey,
                onClick: () => setInsightWindow(winKey),
              }, t(labelKey))),
            ),
          ),

          insightSum.taskCount === 0
            ? h('p', { className: 'mopheus-muted' }, t('taskInsightsEmpty'))
            : h('div', null,
                h('div', { className: 'mopheus-insight-kpis' },
                  h('div', { className: 'mopheus-kpi-card', 'data-tone': 'blue' },
                    h('div', { className: 'mopheus-kpi-label' }, t('insightSourcesLabel')),
                    h('div', { className: 'mopheus-kpi-value', style: { fontSize: '18px' } },
                      `${t('triggerMember')} ${insightSum.sources.member.calls} · ${t('triggerScheduled')} ${insightSum.sources.scheduled.calls}`,
                    ),
                    h('div', { className: 'mopheus-kpi-sub mopheus-num' },
                      `${t('triggerSubtask')} ${insightSum.sources.subtask.calls} · ${t('triggerMember')} ${formatCompact(insightSum.sources.member.tokens)}`,
                    ),
                  ),
                  h('div', { className: 'mopheus-kpi-card', 'data-tone': 'amber' },
                    h('div', { className: 'mopheus-kpi-label' }, t('insightFailedLabel')),
                    h('div', { className: 'mopheus-kpi-value', style: { fontSize: '18px' } }, formatCompact(insightSum.failedTokens)),
                    h('div', { className: 'mopheus-kpi-sub mopheus-num' },
                      `${insightSum.failedCount} / ${insightSum.taskCount} (${insightFailPct.toFixed(1)}%)`,
                    ),
                  ),
                  h('div', { className: 'mopheus-kpi-card', 'data-tone': 'violet' },
                    h('div', { className: 'mopheus-kpi-label' }, t('insightAvgDurLabel')),
                    h('div', { className: 'mopheus-kpi-value', style: { fontSize: '18px' } }, formatDuration(insightAvgDurationMs)),
                    h('div', { className: 'mopheus-kpi-sub mopheus-num' },
                      `${t('taskStatusDone')} ${insightSum.completedCount} / ${insightSum.taskCount}`,
                    ),
                  ),
                  h('div', { className: 'mopheus-kpi-card', 'data-tone': 'emerald' },
                    h('div', { className: 'mopheus-kpi-label' }, t('insightResourceLabel')),
                    h('div', { className: 'mopheus-kpi-value', style: { fontSize: '18px' } }, formatBytes(insightSum.maxPeakMemoryBytes)),
                    h('div', { className: 'mopheus-kpi-sub mopheus-num' },
                      `${t('colDiskWrite')}: ${formatBytes(insightSum.totalWriteBytes)}`,
                    ),
                  ),
                ),

                data.insights.userAgents.length > 0
                  ? h('div', null,
                      h('div', { className: 'mopheus-insight-subhead' },
                        h('h3', null, t('userAgentMatrixTitle')),
                      ),
                      h('div', { className: 'mopheus-user-grid' },
                        data.insights.userAgents.map((ua, idx) => h('article', { key: ua.key, className: 'mopheus-user-card' },
                          h('div', { className: 'mopheus-user-head mopheus-agent-head' },
                            h('div', { className: 'mopheus-user-id' },
                              h('span', { className: idx < 3 ? `mopheus-rank mopheus-rank-${idx + 1}` : 'mopheus-rank' }, `#${idx + 1}`),
                              h('span', { className: 'mopheus-agent-name', title: `${ua.userName} → ${ua.agentName}` }, `${ua.userName} → ${ua.agentName}`),
                            ),
                            h('span', { className: 'mopheus-user-tokens mopheus-num', title: ua.tokens.toLocaleString() }, formatCompact(ua.tokens)),
                          ),
                          h('div', { className: 'mopheus-token-bar-bg' },
                            h('div', {
                              className: 'mopheus-token-bar-fill',
                              style: { width: `${Math.max(4, Math.round((ua.tokens / maxUserAgentTokens) * 100))}%` },
                            }),
                          ),
                          h('div', { className: 'mopheus-user-stats' },
                            h('div', { className: 'mopheus-mini-stat' },
                              h('span', { className: 'mopheus-mini-label' }, t('colCalls')),
                              h('span', { className: 'mopheus-mini-value' }, ua.calls.toLocaleString()),
                            ),
                            h('div', { className: 'mopheus-mini-stat' },
                              h('span', { className: 'mopheus-mini-label' }, t('colSuccessRate')),
                              h('span', { className: 'mopheus-mini-value' },
                                ua.successRate === null ? '—' : `${(ua.successRate * 100).toFixed(1)}%`,
                              ),
                            ),
                            h('div', { className: 'mopheus-mini-stat' },
                              h('span', { className: 'mopheus-mini-label' }, t('colAvgDuration')),
                              h('span', { className: 'mopheus-mini-value' }, formatDuration(ua.avgDurationMs)),
                            ),
                          ),
                          h('div', { className: 'mopheus-user-split' },
                            h('span', null, `${t('colPrimaryModel')}: ${ua.primaryModel || '—'}`),
                            h('span', null, ua.workspaceName),
                          ),
                        )),
                      ),
                    )
                  : null,

                data.insights.topTasks.length > 0
                  ? h('div', null,
                      h('div', { className: 'mopheus-insight-subhead' },
                        h('h3', null, t('topTasksTitle')),
                      ),
                      h('div', { className: 'mopheus-user-grid' },
                        data.insights.topTasks.map((task, idx) => {
                          const title = task.ticketNumber !== null && task.ticketTitle !== ''
                            ? `#${task.ticketNumber} ${task.ticketTitle}`
                            : (task.ticketTitle || t('taskUntitled'))
                          const trigLabel = task.triggerSource === 'scheduled'
                            ? t('triggerScheduled')
                            : task.triggerSource === 'subtask'
                              ? t('triggerSubtask')
                              : t('triggerMember')
                          return h('article', { key: task.key, className: 'mopheus-user-card' },
                            h('div', { className: 'mopheus-user-head mopheus-agent-head' },
                              h('div', { className: 'mopheus-user-id' },
                                h('span', { className: idx < 3 ? `mopheus-rank mopheus-rank-${idx + 1}` : 'mopheus-rank' }, `#${idx + 1}`),
                                h('span', { className: 'mopheus-agent-name', title }, title),
                              ),
                              h('span', { className: 'mopheus-user-tokens mopheus-num', title: task.tokens.toLocaleString() }, formatCompact(task.tokens)),
                            ),
                            h('div', { className: 'mopheus-row' },
                              h('span', {
                                className: 'mopheus-badge-pill',
                                'data-tone': task.status === 'failed' ? 'danger' : (task.status === 'completed' ? 'ok' : undefined),
                              }, task.status === 'failed' ? t('taskStatusFailed') : (task.status === 'completed' ? t('taskStatusDone') : task.status || '—')),
                              h('span', { className: 'mopheus-badge-pill' }, trigLabel),
                              task.primaryModel ? h('span', { className: 'mopheus-badge-pill' }, task.primaryModel) : null,
                            ),
                            h('div', { className: 'mopheus-user-stats' },
                              h('div', { className: 'mopheus-mini-stat' },
                                h('span', { className: 'mopheus-mini-label' }, t('colDuration')),
                                h('span', { className: 'mopheus-mini-value' }, formatDuration(task.durationMs)),
                              ),
                              h('div', { className: 'mopheus-mini-stat' },
                                h('span', { className: 'mopheus-mini-label' }, t('colPeakMem')),
                                h('span', { className: 'mopheus-mini-value' }, formatBytes(task.peakMemoryBytes)),
                              ),
                              h('div', { className: 'mopheus-mini-stat' },
                                h('span', { className: 'mopheus-mini-label' }, t('colDiskWrite')),
                                h('span', { className: 'mopheus-mini-value' }, formatBytes(task.writeBytes)),
                              ),
                            ),
                            h('div', { className: 'mopheus-user-split' },
                              h('span', null, `${task.userName} · ${task.agentName}`),
                              h('span', null, task.workspaceName),
                            ),
                          )
                        }),
                      ),
                    )
                  : null,
              ),
        ),
      )
    }

    const GUARD_UI_FIELDS = [
      { key: 'enabled', labelKey: 'guardEnabled', flag: '--enabled', kind: 'bool', advanced: false },
      { key: 'perTaskMaxNetTokens', labelKey: 'guardNetTokens', flag: '--per-task-max-net-tokens', kind: 'int', unit: 'tokens', sourceKey: 'net_tokens', advanced: false },
      { key: 'perTaskMaxTotalTokens', labelKey: 'guardTotalTokens', flag: '--per-task-max-total-tokens', kind: 'int', unit: 'tokens', sourceKey: 'total_tokens', advanced: false },
      { key: 'perTaskMaxTurns', labelKey: 'guardMaxTurns', flag: '--per-task-max-turns', kind: 'int', sourceKey: 'turns', advanced: false },
      { key: 'tokenAlarmRatio', labelKey: 'guardTokenAlarmRatio', flag: '--token-alarm-ratio', kind: 'float', step: '0.05', min: '0.5', max: '0.95', advanced: false },
      { key: 'burnRateWindow', labelKey: 'guardBurnWindow', flag: '--burn-rate-window', kind: 'duration', sourceKey: 'burn_rate', advanced: false },
      { key: 'burnRateMaxTokens', labelKey: 'guardBurnTokens', flag: '--burn-rate-max-tokens', kind: 'int', unit: 'tokens', sourceKey: 'burn_rate', advanced: false },
      { key: 'idleTimeout', labelKey: 'guardIdleTimeout', flag: '--idle-timeout', kind: 'duration', sourceKey: 'idle', advanced: false },
      { key: 'perTaskRssBytes', labelKey: 'guardTaskRss', flag: '--per-task-rss-bytes', kind: 'int', unit: 'bytes', sourceKey: 'rss', advanced: true },
      { key: 'runtimeTotalRssBytes', labelKey: 'guardRuntimeRss', flag: '--runtime-total-rss-bytes', kind: 'int', unit: 'bytes', sourceKey: 'runtime_total_rss', advanced: true },
      { key: 'maxProcesses', labelKey: 'guardMaxProcs', flag: '--max-processes', kind: 'int', sourceKey: 'process_count', advanced: true },
      { key: 'alarmRatio', labelKey: 'guardAlarmRatio', flag: '--alarm-ratio', kind: 'float', step: '0.05', min: '0.5', max: '0.95', advanced: true },
      { key: 'grace', labelKey: 'guardMemoryGrace', flag: '--memory-grace', kind: 'duration', advanced: true },
      { key: 'perTaskMaxCpuPercent', labelKey: 'guardCpuPercent', flag: '--per-task-max-cpu-percent', kind: 'float', step: '50', sourceKey: 'cpu_percent', advanced: true },
      { key: 'cpuGrace', labelKey: 'guardCpuGrace', flag: '--cpu-grace', kind: 'duration', advanced: true },
      { key: 'perTaskMaxDiskWriteBytes', labelKey: 'guardDiskWriteBytes', flag: '--per-task-max-disk-write-bytes', kind: 'int', unit: 'bytes', sourceKey: 'disk_write_bytes', advanced: true },
      { key: 'perTaskMaxDiskWriteRateBps', labelKey: 'guardDiskWriteRate', flag: '--per-task-max-disk-write-rate-bps', kind: 'int', unit: 'bps', sourceKey: 'disk_write_rate', advanced: true },
      { key: 'minHostFreeDiskBytes', labelKey: 'guardMinFreeDisk', flag: '--min-host-free-disk-bytes', kind: 'int', unit: 'bytes', sourceKey: 'host_disk_free_bytes', advanced: true },
      { key: 'diskIoGrace', labelKey: 'guardDiskGrace', flag: '--disk-io-grace', kind: 'duration', advanced: true },
      { key: 'perTaskMaxPsiMemoryAvg10', labelKey: 'guardPsiMem', flag: '--per-task-max-psi-memory-avg10', kind: 'float', step: '1', sourceKey: 'psi_memory', advanced: true },
      { key: 'perTaskMaxPsiIoAvg10', labelKey: 'guardPsiIo', flag: '--per-task-max-psi-io-avg10', kind: 'float', step: '1', sourceKey: 'psi_io', advanced: true },
      { key: 'psiGrace', labelKey: 'guardPsiGrace', flag: '--psi-grace', kind: 'duration', advanced: true },
    ]

    function GuardConfigCard({ profile, selected, workspaces, workspaceFilter, t }) {
      const wsOptions = React.useMemo(() => {
        if (Array.isArray(workspaces) && workspaces.length > 0) return workspaces
        if (typeof selected?.workspaceId === 'string' && selected.workspaceId !== '') {
          return [{ id: selected.workspaceId, name: selected.workspaceId }]
        }
        return []
      }, [workspaces, selected])

      const [wsId, setWsId] = React.useState('')
      const [targets, setTargets] = React.useState({ runtimes: [], agents: [] })
      const [targetsLoading, setTargetsLoading] = React.useState(false)
      const [targetsError, setTargetsError] = React.useState(null)
      const [runtimeId, setRuntimeId] = React.useState('')
      const [agentId, setAgentId] = React.useState('')
      const [configLoading, setConfigLoading] = React.useState(false)
      const [configError, setConfigError] = React.useState(null)
      const [savedValues, setSavedValues] = React.useState(null)
      const [draftValues, setDraftValues] = React.useState(null)
      const [sources, setSources] = React.useState({})
      const [showAdvanced, setShowAdvanced] = React.useState(false)
      const [saving, setSaving] = React.useState(false)
      const [confirmReset, setConfirmReset] = React.useState(false)
      const [feedback, setFeedback] = React.useState(null)
      const targetsReqSeqRef = React.useRef(0)
      const guardReqSeqRef = React.useRef(0)

      React.useEffect(() => {
        if (wsOptions.length === 0) {
          setWsId('')
          return
        }
        setWsId((prev) => {
          if (workspaceFilter !== '__all__' && wsOptions.some((w) => w.id === workspaceFilter)) return workspaceFilter
          if (prev !== '' && wsOptions.some((w) => w.id === prev)) return prev
          if (selected?.workspaceId && wsOptions.some((w) => w.id === selected.workspaceId)) return selected.workspaceId
          return wsOptions[0].id
        })
      }, [wsOptions, workspaceFilter, selected])

      const loadTargets = React.useCallback(async (cancelledRef) => {
        const reqSeq = ++targetsReqSeqRef.current
        if (!profile || !wsId) {
          setTargets({ runtimes: [], agents: [] })
          setTargetsLoading(false)
          setTargetsError(null)
          return
        }
        setTargetsLoading(true)
        setTargetsError(null)
        try {
          const data = await request(`/guard/targets?profile=${encodeURIComponent(profile)}&workspaceId=${encodeURIComponent(wsId)}`)
          if (cancelledRef?.current || reqSeq !== targetsReqSeqRef.current) return
          if (data?.httpStatus === 404) {
            setTargets({ runtimes: [], agents: [] })
            setTargetsError(t('guardRouteMissing'))
            return
          }
          if (data?.ok !== true) {
            setTargets({ runtimes: [], agents: [] })
            setTargetsError(errorText(data, t) || t('guardTargetsFailed'))
            return
          }
          const nextRuntimes = Array.isArray(data.runtimes)
            ? data.runtimes.filter((rt) => String(rt?.statusName ?? '').toLowerCase() !== 'offline')
            : []
          setTargets({
            runtimes: nextRuntimes,
            agents: Array.isArray(data.agents) ? data.agents : [],
          })
        } catch {
          if (!cancelledRef?.current && reqSeq === targetsReqSeqRef.current) {
            setTargetsError(t('guardTargetsFailed'))
          }
        } finally {
          if (!cancelledRef?.current && reqSeq === targetsReqSeqRef.current) {
            setTargetsLoading(false)
          }
        }
      }, [profile, wsId, t])

      React.useEffect(() => {
        setRuntimeId('')
        setAgentId('')
        setFeedback(null)
        const cancelledRef = { current: false }
        void loadTargets(cancelledRef)
        return () => { cancelledRef.current = true }
      }, [profile, wsId, loadTargets])

      const loadGuard = React.useCallback(async (cancelledRef) => {
        const reqSeq = ++guardReqSeqRef.current
        if (!profile || !wsId) {
          setConfigLoading(false)
          return
        }
        setConfigLoading(true)
        setConfigError(null)
        setConfirmReset(false)
        try {
          const effectiveAgentId = runtimeId ? '' : agentId
          const qs = `?profile=${encodeURIComponent(profile)}&workspaceId=${encodeURIComponent(wsId)}&runtimeId=${encodeURIComponent(runtimeId)}&agentId=${encodeURIComponent(effectiveAgentId)}`
          const data = await request('/guard/config' + qs)
          if (cancelledRef?.current || reqSeq !== guardReqSeqRef.current) return
          if (data?.httpStatus === 404) {
            setConfigError(t('guardRouteMissing'))
            setSavedValues(null)
            setDraftValues(null)
            return
          }
          if (data?.ok !== true) {
            setConfigError(errorText(data, t))
            setSavedValues(null)
            setDraftValues(null)
            return
          }
          setSavedValues(data.values ?? {})
          setDraftValues({ ...(data.values ?? {}) })
          setSources(data.sources ?? {})
        } catch {
          if (!cancelledRef?.current && reqSeq === guardReqSeqRef.current) {
            setConfigError(t('errHttp'))
          }
        } finally {
          if (!cancelledRef?.current && reqSeq === guardReqSeqRef.current) {
            setConfigLoading(false)
          }
        }
      }, [profile, wsId, runtimeId, agentId, t])

      React.useEffect(() => {
        if (!profile || !wsId) return undefined
        const cancelledRef = { current: false }
        void loadGuard(cancelledRef)
        return () => { cancelledRef.current = true }
      }, [profile, wsId, runtimeId, agentId, loadGuard])

      const { dirtyPatch, invalidFields } = React.useMemo(() => {
        if (!savedValues || !draftValues) return { dirtyPatch: {}, invalidFields: {} }
        const patch = {}
        const invalid = {}
        const durationRe = /^(?:\d+(?:\.\d+)?(?:h|m|s|ms))+$/
        for (const spec of GUARD_UI_FIELDS) {
          const cur = draftValues[spec.key]
          const orig = savedValues[spec.key]
          if (spec.kind === 'bool') {
            if (Boolean(cur) !== Boolean(orig)) patch[spec.key] = Boolean(cur)
          } else if (spec.kind === 'duration') {
            const curText = String(cur ?? '').trim()
            if (curText !== String(orig ?? '')) {
              if (!durationRe.test(curText)) invalid[spec.key] = true
              else patch[spec.key] = curText
            }
          } else {
            const curStr = String(cur ?? '').trim()
            const origStr = String(orig ?? '')
            if (curStr !== origStr) {
              if (curStr === '') {
                invalid[spec.key] = true
                continue
              }
              const curNum = Number(curStr)
              const minVal = spec.min !== undefined ? Number(spec.min) : 0
              const maxVal = spec.max !== undefined ? Number(spec.max) : Infinity
              const validType = spec.kind === 'int' ? Number.isInteger(curNum) : Number.isFinite(curNum)
              if (!validType || curNum < minVal || curNum > maxVal) {
                invalid[spec.key] = true
              } else if (curNum !== Number(origStr)) {
                patch[spec.key] = curNum
              }
            }
          }
        }
        return { dirtyPatch: patch, invalidFields: invalid }
      }, [savedValues, draftValues])

      const dirtyKeys = Object.keys(dirtyPatch)
      const invalidKeys = Object.keys(invalidFields)
      const selectedAgentObj = targets.agents.find((a) => a.id === agentId) ?? null
      const effectiveAgentId = runtimeId ? '' : agentId

      const cmdPreview = React.useMemo(() => {
        if (!profile || !wsId) return ''
        const parts = ['mopheus', '--profile', profile, '--workspace-id', wsId, 'guard', 'config']
        if (dirtyKeys.length === 0) {
          parts.push('get')
          if (runtimeId) parts.push('--runtime-id', runtimeId)
          else if (effectiveAgentId) parts.push('--agent-id', effectiveAgentId)
          parts.push('-o', 'json')
          return parts.join(' ')
        }
        parts.push('set')
        if (runtimeId) parts.push('--runtime-id', runtimeId)
        else if (effectiveAgentId) parts.push('--agent-id', effectiveAgentId)
        for (const spec of GUARD_UI_FIELDS) {
          if (!(spec.key in dirtyPatch)) continue
          const val = dirtyPatch[spec.key]
          if (spec.kind === 'bool') parts.push(`${spec.flag}=${val ? 'true' : 'false'}`)
          else parts.push(spec.flag, String(val))
        }
        return parts.join(' ')
      }, [profile, wsId, runtimeId, effectiveAgentId, dirtyKeys, dirtyPatch])

      const submitGuardMutation = async (payload, successKey) => {
        if (saving) return
        const reqSeq = guardReqSeqRef.current
        setSaving(true)
        setFeedback(null)
        try {
          const res = await request('/guard/config', {
            method: 'POST',
            body: JSON.stringify({
              profile,
              workspaceId: wsId,
              runtimeId,
              agentId: effectiveAgentId,
              ...payload,
            }),
          })
          if (reqSeq !== guardReqSeqRef.current) return
          if (res?.ok !== true) {
            setFeedback({ ok: false, text: errorText(res, t) })
            return
          }
          if (res.values) {
            setSavedValues(res.values)
            setDraftValues({ ...res.values })
            setSources(res.sources ?? {})
            setFeedback({ ok: true, text: t(successKey) })
          } else {
            const expectedReloadSeq = guardReqSeqRef.current + 1
            await loadGuard()
            if (guardReqSeqRef.current === expectedReloadSeq) {
              setFeedback({ ok: true, text: t(successKey) })
            }
          }
        } catch {
          if (reqSeq === guardReqSeqRef.current) {
            setFeedback({ ok: false, text: t('errHttp') })
          }
        } finally {
          setSaving(false)
        }
      }

      const savePatch = async () => {
        if (dirtyKeys.length === 0 || invalidKeys.length > 0 || saving) return
        await submitGuardMutation({ patch: dirtyPatch }, 'guardSaved')
      }

      const resetScope = async () => {
        if (saving) return
        setConfirmReset(false)
        await submitGuardMutation({ reset: true }, 'guardResetDone')
      }

      const visibleFields = GUARD_UI_FIELDS.filter((f) => showAdvanced || !f.advanced)

      const formatUnitHint = (spec, val) => {
        const num = Number(val)
        if (!Number.isFinite(num) || num < 0) return spec.flag
        if (spec.unit === 'tokens') return `${formatCompact(num)} · ${spec.flag}`
        if (spec.unit === 'bytes') return `${formatBytes(num)} · ${spec.flag}`
        if (spec.unit === 'bps') return `${formatBytes(num)}/s · ${spec.flag}`
        return spec.flag
      }

      return h('section', { className: 'mopheus-card' },
        h('div', { className: 'mopheus-card-head' },
          h('div', null,
            h('h2', { className: 'mopheus-card-title' }, t('guardTitle')),
            h('p', { className: 'mopheus-card-sub' }, t('guardSub')),
          ),
          h('button', {
            type: 'button',
            className: 'mopheus-btn',
            onClick: () => {
              void loadTargets()
              void loadGuard()
            },
            disabled: configLoading || targetsLoading || saving || !wsId,
          }, configLoading || targetsLoading ? t('loading') : t('refresh')),
        ),

        wsOptions.length === 0
          ? h('p', { className: 'mopheus-muted' }, t('guardEmptyWs'))
          : h('div', null,
              h('div', { className: 'mopheus-guard-targets' },
                h('div', { className: 'mopheus-mini-stat' },
                  h('label', { className: 'mopheus-field-label', htmlFor: 'dsh-mopheus-guard-ws' }, t('guardWorkspace')),
                  h('select', {
                    id: 'dsh-mopheus-guard-ws',
                    className: 'mopheus-pill-select',
                    value: wsId,
                    disabled: saving,
                    onChange: (e) => setWsId(e.target.value),
                  }, wsOptions.map((w) => h('option', { key: w.id, value: w.id }, w.name))),
                ),
                h('div', { className: 'mopheus-mini-stat' },
                  h('label', { className: 'mopheus-field-label', htmlFor: 'dsh-mopheus-guard-rt' },
                    `${t('guardRuntime')} (${targetsLoading ? t('loading') : targets.runtimes.length})`,
                  ),
                  h('select', {
                    id: 'dsh-mopheus-guard-rt',
                    className: 'mopheus-pill-select',
                    value: runtimeId,
                    disabled: saving || targetsLoading,
                    onChange: (e) => {
                      const nextRt = e.target.value
                      setRuntimeId(nextRt)
                      if (nextRt !== '') setAgentId('')
                      setFeedback(null)
                    },
                  },
                    h('option', { value: '' }, t('guardAllRuntimes')),
                    targets.runtimes.map((rt) => h('option', { key: rt.id, value: rt.id },
                      `${rt.name}${rt.deviceName ? ` · ${rt.deviceName}` : ''}${rt.statusName ? ` (${rt.statusName})` : ''}`,
                    )),
                  ),
                ),
                h('div', { className: 'mopheus-mini-stat' },
                  h('label', { className: 'mopheus-field-label', htmlFor: 'dsh-mopheus-guard-ag' },
                    `${t('guardAgent')} (${targetsLoading ? t('loading') : targets.agents.length})`,
                  ),
                  h('select', {
                    id: 'dsh-mopheus-guard-ag',
                    className: 'mopheus-pill-select',
                    value: agentId,
                    disabled: saving || targetsLoading,
                    onChange: (e) => {
                      const nextAg = e.target.value
                      setAgentId(nextAg)
                      if (nextAg !== '') setRuntimeId('')
                      setFeedback(null)
                    },
                  },
                    h('option', { value: '' }, t('guardAllAgents')),
                    targets.agents.map((ag) => h('option', { key: ag.id, value: ag.id }, ag.name)),
                  ),
                ),
              ),

              targetsError !== null
                ? h('p', { className: 'mopheus-error', style: { marginTop: '8px' }, role: 'alert' }, targetsError)
                : null,

              selectedAgentObj
                && selectedAgentObj.runtimeId
                && runtimeId !== selectedAgentObj.runtimeId
                && targets.runtimes.some((rt) => rt.id === selectedAgentObj.runtimeId)
                ? h('div', { className: 'mopheus-actions' },
                    h('button', {
                      type: 'button',
                      className: 'mopheus-chip',
                      onClick: () => {
                        setRuntimeId(selectedAgentObj.runtimeId)
                        setAgentId('')
                        setFeedback(null)
                      },
                    }, t('guardUseBoundRuntime')),
                  )
                : null,

              configError !== null
                ? h('p', { className: 'mopheus-error', style: { marginTop: '10px' } }, configError)
                : configLoading && draftValues === null
                  ? h('p', { className: 'mopheus-muted', style: { marginTop: '10px' } }, t('guardLoading'))
                  : draftValues !== null
                    ? h('div', null,
                        h('div', { className: 'mopheus-guard-grid' },
                          visibleFields.map((spec) => {
                            const isDirty = spec.key in dirtyPatch
                            const isInvalid = spec.key in invalidFields
                            const srcInfo = spec.sourceKey ? sources[spec.sourceKey] : null
                            const isOverride = srcInfo && srcInfo.tier && srcInfo.tier !== 'tier1_builtin'
                            const val = draftValues[spec.key]
                            return h('div', {
                              key: spec.key,
                              className: 'mopheus-field',
                              'data-dirty': isDirty ? 'true' : 'false',
                              'data-invalid': isInvalid ? 'true' : 'false',
                            },
                              h('div', { className: 'mopheus-field-head' },
                                h('span', { className: 'mopheus-field-label' }, t(spec.labelKey)),
                                srcInfo
                                  ? h('span', {
                                      className: 'mopheus-badge-pill',
                                      'data-tone': isOverride ? 'ok' : undefined,
                                      title: srcInfo.source || srcInfo.tier,
                                    }, isOverride ? (srcInfo.source || t('guardTierOverride')) : t('guardTierDefault'))
                                  : null,
                              ),
                              spec.kind === 'bool'
                                ? h('label', { className: 'mopheus-switch-row' },
                                    h('input', {
                                      type: 'checkbox',
                                      checked: Boolean(val),
                                      disabled: saving,
                                      onChange: (e) => {
                                        setDraftValues((prev) => ({ ...prev, [spec.key]: e.target.checked }))
                                        setFeedback(null)
                                      },
                                    }),
                                    h('span', null, val ? 'ON' : 'OFF'),
                                  )
                                : h('input', {
                                    className: 'mopheus-field-input',
                                    type: spec.kind === 'duration' ? 'text' : 'number',
                                    step: spec.step ?? '1',
                                    min: spec.min ?? '0',
                                    max: spec.max,
                                    value: String(val ?? ''),
                                    disabled: saving,
                                    onChange: (e) => {
                                      const nextVal = e.target.value
                                      setDraftValues((prev) => ({ ...prev, [spec.key]: nextVal }))
                                      setFeedback(null)
                                    },
                                  }),
                              h('span', { className: 'mopheus-field-hint mopheus-num' },
                                spec.kind === 'bool' ? spec.flag : formatUnitHint(spec, val),
                              ),
                            )
                          }),
                        ),

                        h('div', { className: 'mopheus-cmd-preview', title: cmdPreview },
                          `${t('guardCmdPreview')}: ${cmdPreview}`,
                        ),

                        invalidKeys.length > 0
                          ? h('p', { role: 'alert', className: 'mopheus-error', style: { marginTop: '10px' } }, t('guardInvalidFields'))
                          : null,

                        h('div', { className: 'mopheus-actions' },
                          h('button', {
                            type: 'button',
                            className: 'mopheus-btn mopheus-btn-primary',
                            disabled: dirtyKeys.length === 0 || invalidKeys.length > 0 || saving,
                            onClick: () => void savePatch(),
                          }, saving ? t('guardSaving') : `${t('guardSave')}${dirtyKeys.length > 0 ? ` (${dirtyKeys.length})` : ''}`),
                          h('button', {
                            type: 'button',
                            className: 'mopheus-btn',
                            disabled: (dirtyKeys.length === 0 && invalidKeys.length === 0) || saving,
                            onClick: () => {
                              setDraftValues({ ...savedValues })
                              setFeedback(null)
                            },
                          }, t('guardDiscard')),
                          h('button', {
                            type: 'button',
                            className: 'mopheus-btn',
                            onClick: () => setShowAdvanced((v) => !v),
                          }, showAdvanced ? t('guardAdvancedHide') : t('guardAdvancedShow')),
                          confirmReset === false
                            ? h('button', {
                                type: 'button',
                                className: 'mopheus-btn',
                                disabled: saving,
                                onClick: () => setConfirmReset(true),
                              }, t('guardReset'))
                            : h('div', { className: 'mopheus-row', role: 'alert' },
                                h('span', { className: 'mopheus-warn' }, t('guardResetConfirm')),
                                h('button', {
                                  type: 'button',
                                  className: 'mopheus-btn mopheus-btn-primary',
                                  disabled: saving,
                                  onClick: () => void resetScope(),
                                }, t('guardResetYes')),
                                h('button', {
                                  type: 'button',
                                  className: 'mopheus-btn',
                                  onClick: () => setConfirmReset(false),
                                }, t('cancel')),
                              ),
                        ),

                        feedback !== null
                          ? h('p', {
                              role: feedback.ok ? 'status' : 'alert',
                              className: feedback.ok ? 'mopheus-muted' : 'mopheus-error',
                              style: { marginTop: '8px' },
                            }, feedback.text)
                          : null,
                      )
                    : null,
            ),
      )
    }

    function ConsoleTab({
      profile, workspaces, workspaceFilter,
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

        h(GuardConfigCard, { profile, selected, workspaces, workspaceFilter, t }),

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

      React.useEffect(() => {
        if (profile === '' || overview?.taskSync?.syncing !== true) return
        const timer = window.setTimeout(() => {
          void loadOverview(profile, false)
        }, 5000)
        return () => window.clearTimeout(timer)
      }, [profile, overview, loadOverview])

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
                  'aria-selected': activeTab === 'leaderboard',
                  onClick: () => setActiveTab('leaderboard'),
                }, t('tabLeaderboard')),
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

              activeTab !== 'console' && wsList.length > 0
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

              activeTab !== 'console'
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
                t,
              })
            : activeTab === 'leaderboard'
              ? h(LeaderboardTab, {
                  overview,
                  overviewLoading,
                  overviewError,
                  onRetry: () => void loadOverview(profile, true),
                  workspaceFilter,
                  setWorkspaceFilter,
                  includeCache,
                  userWindow,
                  setUserWindow,
                  t,
                })
              : h(ConsoleTab, {
                profile,
                workspaces: wsList,
                workspaceFilter,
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

    const plugin = {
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
    Object.defineProperties(plugin, {
      aggregateOverview: { value: aggregateOverview },
      OverviewTab: { value: OverviewTab },
      LeaderboardTab: { value: LeaderboardTab },
      ConsoleTab: { value: ConsoleTab },
    })
    return plugin
  },
})
