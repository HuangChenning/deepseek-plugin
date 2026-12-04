# deepseek-plugin

[English](./README.md) | 简体中文

<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="deepseek-plugin 是一个本地 DSH 插件工作区。它的第一个只读流程从浏览器经 DSH Web 和本机 mes CLI 到达实施计划列表。">
</p>

`deepseek-plugin` 是一个工作区，用于独立打包的 DSH Web 插件。目前包含两个插件：
`mes-plan-list`（只读 MES 实施计划列表与逾期风险邮件提醒）和 `dsh-mopheus`
（用于在侧边栏切换 `mopheus` CLI profile 并执行命令的控制面板）。

## 插件一览

### `mes-plan-list` — MES 实施计划列表

插件在 DSH Web 侧边栏加入**实施计划**入口，并在 `/plugins/mes-plan-list` 提供
页面，向本机 DSH Web 的同源接口发起查询。它接受一个日期范围（手工填写，或用
最近 7/30/90 天快捷按钮设定），以及状态与合同类型的任意组合，列出计划 ID、
计划标题、客户、合同类型、执行人、该窗口期内的报工工时、计划开始与结束日期、
进行状态。

结果来自本地缓存，因此重复查询是瞬时的；**同步最新数据**会重新从 MES 取。
所有匹配的计划都会返回——Host 会翻页取全，而不是截断。

**已逾期未结束**的计划还可以按执行人汇总，在显式预览并确认后发送纯文本风险交底
邮件。绝不存在后台自动发送。SMTP、钥匙串与邮箱映射的配置见
[插件 README](./plugins/mes-plan-list/README.md#overdue-risk-email-reminders)。

### `dsh-mopheus` — Mopheus CLI 面板

插件在 DSH Web 左侧栏加入**Mopheus**入口，列出本机 `mopheus profile list`
中的全部 profile，在浏览器 `localStorage` 中记住当前选择，并自动为快捷查询
（工作区、工单、代理、项目、团队、技能、任务、收件箱、用量）或任意输入的
`mopheus` 子命令附加 `--profile <所选>`。

面板还会按需或打开时检查官方发布清单中的 CLI 新版本，并在行内确认后执行
`mopheus upgrade`。二进制解析顺序、引号拆分规则和配置覆盖见
[`plugins/dsh-mopheus/README.md`](./plugins/dsh-mopheus/README.md)。

## 本地安装

### 前置条件

- **Node 24 或更高**。插件的缓存使用内置的 `node:sqlite` 模块，更早的版本没有
  这个模块。开发与 CI 都在 24 上运行。
- **pnpm**，用于 `pnpm register` 和测试。
- **DSH** 且已有 `web` profile（或 `desktop` 等目标 profile）——如果从未启动过，
  先执行一次 `dsh --profile web`，让 profile 存在。
- **`mes` CLI**（用于 `mes-plan-list`）且已登录。可用 `mes auth status` 检查；
  未登录时插件会显示提示条并且查询会失败。
- **`mopheus` CLI**（用于 `dsh-mopheus`）且已安装并登录。可用
  `mopheus profile list` 与 `mopheus config show` 检查。

### 安装

```sh
git clone https://github.com/HuangChenning/deepseek-plugin.git
cd deepseek-plugin
pnpm install
pnpm register
```

两条命令都要在仓库根执行。这是一个 pnpm workspace，各插件的依赖是由仓库根的
`pnpm install` 装上的，在插件子目录下跑不算数。

`pnpm register` 不装任何依赖。漏掉 `pnpm install`，DSH 在加载 `mes-plan-list`
时会报错 `Cannot find package '@deepseek-ai/schemastery'`；而按需加载的
`exceljs` 与 `nodemailer` 若缺失，会在使用邮箱映射或发送邮件时报错。

`pnpm register` 会把 `plugins/*` 下所有插件写入 profile 的依赖项、
`dsh.profile.bundles` 条目（正是它让 DSH 真正加载插件）以及 `node_modules`
软链（如需注册到其他 profile，可执行 `pnpm register -- desktop`）。该命令是
幂等的，并且避开了 `dsh plugin add` 覆盖整个 profile 的 pnpm install——只要
profile 里有任何一个无关包违反供应链策略，那条路就会失败。

运行工作区测试，然后启动 DSH Web：

```sh
pnpm test
dsh --profile web --no-open
```

打开 <http://127.0.0.1:3080>，点击侧边栏的**实施计划**或**Mopheus**。查询与
命令执行都会调用你本机的 CLI；本仓库不包含、也不声称包含任何真实的 MES 或
Mopheus 数据。

### 更新

本仓库已公开。在插件页面使用**设置 → 插件版本 → 检查更新**：它会把
`origin` 固定为官方 HTTPS 地址，并将本机仓库快进到官方 `main`。当 `origin`
已经指向该地址时，等价的终端命令：

```sh
git fetch origin main
git merge --ff-only FETCH_HEAD
```

两种方式都需要在之后**重启 DSH**，新代码才会被加载。插件不发布到 npm，也不进
DSH 插件市场；本仓库是唯一来源。

插件内的更新会在这次拉取改动了 `package.json` 或 `pnpm-lock.yaml` 时替你装好新
依赖；终端里的更新不会，遇到这种情况请自己在仓库根执行 `pnpm install`。
更新后**不需要**重新执行 `pnpm register`——只有移动或重命名这个克隆之后才需要，
因为那会让 profile 里的符号链接指向旧路径。

#### 从 ≤ v0.5.1 的一次性升级桥接

v0.5.1 及更早的升级器仍按你本机现有的 `origin` 拉取，在成功拿到新版代码之前
无法自我修复。若插件内更新仍然失败，在仓库根执行一次下面的命令。它不依赖
`gh`，也不会覆盖未提交改动：

```sh
test -z "$(git status --porcelain)" || { echo "请先提交或还原未提交改动"; exit 1; }
git remote set-url origin https://github.com/HuangChenning/deepseek-plugin.git
git fetch origin main
git merge --ff-only FETCH_HEAD
pnpm install
```

升到 v0.5.2 或更新版本后，插件会固定走官方 HTTPS，此后不必再跑这组步骤。

### 本地数据

查询结果缓存在每台机器自己的 SQLite 数据库里，位置是
`~/.dsh/storages/mes-plan-list/plans.db`，在你第一次查询时创建。它不会离开本机，
也不属于本仓库。插件的设置页会显示当前缓存条数，并可清空。

邮件提醒的数据——SMTP 设置、执行人邮箱映射和发送历史——存在**另一个**数据库
`~/.dsh/storages/mes-plan-list/mail.db` 里，因此清空计划缓存不会连带删除它们。
SMTP 密码只存在 macOS 钥匙串中。两者都不属于本仓库。

工时只按你查询的日期范围拉取。**「同步最新数据」会强制重新拉取报工记录，
因此较慢。** 报工数量比计划高出大约一个数量级，同步一个月大约需要一分钟。
如果普通查询的日期范围尚无工时缓存，插件也会首次自动补齐该范围；之后的重复查询
直接读取缓存。表格因此会显示实际工时或 `0`，而不是 `—`。

## 筛选条件

| 状态 | | 合同类型 | |
| --- | --- | --- | --- |
| `0` | 未开始 | `0` | 巡检 |
| `1` | 进行中 | `1` | 培训 |
| `3` | 已逾期未结束 | `2` | 现场人天 |
| | | `3` | 驻场 |
| | | `4` | 售前POC |
| | | `5` | 维保 |
| | | `6` | 内部事项 |

已结束（`2`）的计划一律不显示，也没有对应的筛选项。

计划只要与查询窗口**有交集**就会列出，而不必整个落在窗口内——MES 自身的过滤只支持
后者，那会让一个 5 月到 8 月的计划在 8 月的查询里消失，也会因为「进行中」的计划结束
日期在未来而把它们整类漏掉。

因此同步取的是**全部**计划而不是你查询的范围，本地数据库是一份完整副本。之后任何
窗口、任何筛选组合都在本地即时完成，不存在「缓存范围够不够」这个问题。

MES 自身无法组合多个值——`--status 2,3` 返回空，`--check-type` 只接受单个整数
——因此筛选是在本地缓存上完成的，缓存里存的是整个窗口的数据。

## 工作区结构

```text
.
├── assets/readme/          # 仓库 README 视觉素材
├── plugins/
│   ├── dsh-mopheus/        # Mopheus CLI 面板插件、源码、测试与多语言文案
│   └── mes-plan-list/      # MES 实施计划与邮件提醒插件、源码、测试与说明
├── scripts/                # profile 注册
├── CHANGELOG.md
├── package.json
└── pnpm-workspace.yaml
```

每个插件拥有自己的依赖、源码、测试、patch 配置和 README。根包只负责工作区级别的
命令；在两个插件出现稳定且经过测试的共同需求之前，不引入共享包。

## 安全边界

### `mes-plan-list`（只读）

`mes-plan-list` 不创建、不修改、不删除、不导出，也不以任何方式改动 MES 计划。
Host 会校验允许的字段，并以固定的进程参数调用本机 `mes` 二进制——绝不经过
shell——因此浏览器输入无法塞进另一个 CLI 参数。

邮件提醒是唯一会把数据发出本机的功能，但它仍在这条边界内：只读取计划，不回写，
既不关闭计划也不读取收件箱。每次发送都必须经过预览和显式确认，且服务端会在第一
封邮件发出之前，再次向 MES 核验每条计划的状态。

### `dsh-mopheus`（可执行读写命令）

`dsh-mopheus` 通过 `execFile` 直接传递参数数组（绝不经过 shell），禁止在输入
命令中自带 `--profile`，对写请求强制同源与 `application/json` 校验，且升级
动作需经行内二次确认。但由于它可以执行 `mopheus` 支持的所有子命令（包括创建、
更新或删除 Mopheus 资源），且 `config show -o json` 会输出 token，请将其视为
本机终端，切勿把 DSH 端口暴露到外部网络。

发布历史见 [CHANGELOG.md](./CHANGELOG.md)；各插件自身的工作流与配置详见
[`plugins/mes-plan-list/README.md`](./plugins/mes-plan-list/README.md) 与
[`plugins/dsh-mopheus/README.md`](./plugins/dsh-mopheus/README.md)。
