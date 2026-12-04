# dsh-mopheus

A DeepSeek Harness Web plugin that puts a **Mopheus** entry in the left sidebar.
The panel lists the local `mopheus` CLI profiles, switches the profile used for
every command, and runs `mopheus` subcommands against the selected profile.

## Prerequisites

- DeepSeek Harness with the Web GUI (the profile this bundle is installed into).
- The `mopheus` CLI installed and signed in. Check with:

  ```sh
  mopheus profile list
  mopheus config show
  ```

  The plugin looks for the binary in this order: `config.binary`, the
  `MORPHEUS_BIN` environment variable, `~/.local/bin/mopheus`,
  `/usr/local/bin/mopheus`, `/opt/homebrew/bin/mopheus`, then `mopheus` on
  `PATH`. The Desktop app launched from Finder often does not inherit a shell
  `PATH`, so the absolute-path fallbacks matter.

## Install

Install the directory through **Plugins → Add plugin** in DSH Web, pointing at
this folder. In an agent session with the plugin manager, the equivalent is
`install_bundle` with the absolute directory. The workspace's registration
script also works from the repository root:

```sh
pnpm register -- desktop
```

The profile must load the package: its `dsh.profile.bundles` list has to contain
`dsh-mopheus`. Installing as a bundle writes both the dependency and the bundle
entry.

## Use

1. Click the **Mopheus** icon in the left sidebar. It sits among the sidebar's
   global panel icons; clicking it opens the central panel.
2. The **Profile** selector at the top lists every profile from
   `mopheus profile list`. Switching it changes the profile used across every
   tab; the choice is remembered in this browser's `localStorage`.
3. The **Overview** tab (default) aggregates workspace capacity (workspaces,
   agents, skills, scheduled jobs), stacked model/daily token usage across
   Today / 7 days / 30 days with cache hit rate, a 22-week daily activity
   heatmap (by calls or tokens), and a sortable user card leaderboard. You can
   filter to a specific workspace or toggle cache token inclusion
   instantaneously.
4. The **Console** tab runs arbitrary `mopheus` subcommands without the leading
   `mopheus` (for example `ticket list --limit 10`), provides **Quick queries**,
   and checks/runs `mopheus upgrade`. The selected profile is applied
   automatically as `--profile <selected>`.

The `CLI active` marker in the selector is the profile `mopheus config show`
reports for the environment that launched DSH. Selecting a different profile in
the panel does not rewrite the CLI's own default; it only changes the `--profile`
flag the plugin passes.

## Profile switching

The CLI accepts a profile per call through `--profile` or `MOPHEUS_PROFILE`.
There is no persistent `mopheus profile use` command, so the plugin owns the
selection: it stores the chosen profile in the browser and passes
`--profile <selected>` to every invocation. A command typed into the panel may
not contain `--profile` or `--profile=…`; the panel's selector is the only way
to change it.

## Quoting rules

The command field is split into an argument array with POSIX-like quoting:

- Single quotes preserve everything literally, including backslashes:
  `--body 'line1\nline2'` passes the two characters `\` and `n`.
- Double quotes allow `\"` and `\\`; any other backslash is kept as written, so
  `--path "C:\tmp"` stays `C:\tmp`.
- Outside quotes, a backslash escapes the next character.
- An unclosed quote is an error rather than a guess.

## Safety and limits

- The panel runs the same commands the CLI runs, including commands that create,
  update, or delete Mopheus resources. Treat it like a terminal.
- Arguments are passed to `execFile` as an array, never through a shell, so text
  in the command field cannot become a different executable or a shell operator.
- A single command has a default 60 s timeout; set `config.timeoutMs` (1 000 –
  300 000) in `cordis.patch.yml` to widen it.
- Output is capped at 16 MiB. The panel shows the exit code, stdout, and stderr.
- The routes are same-origin and require `application/json` for POST, which
  blocks ordinary cross-site form submissions. They do not authenticate the
  caller: anything that can reach the local DSH port can run a mopheus
  subcommand, and `config show -o json` prints a token. This matches the other
  loopback plugins in this profile; do not expose the DSH port to a network.
- The panel shows localized text for each failure it knows about and falls back
  to the CLI's own message otherwise.

## CLI updates

Opening the panel checks the published mopheus CLI version automatically, and
**Check for updates** re-checks on demand. The card shows the installed version.
When a newer release exists it shows the latest version, the release date, and an
**Upgrade to <version>** button. Pressing it asks for confirmation inline, then
runs `mopheus upgrade` and shows the CLI's own output plus the version actually
installed afterwards.

The check itself is read-only: the CLI's `upgrade` subcommand only downloads and
installs — it has no check-only mode — so the plugin reads the same release
manifest the CLI uses and compares `version` with the local `mopheus version`.
Nothing is downloaded or replaced until you press the button and confirm.

Details:

- The manifest result is cached for 10 minutes so opening the panel repeatedly
  does not hammer the release server. **Check for updates** bypasses the cache.
- The manifest address is the same base the CLI's own `--manifest-url` expects,
  so the version the card reports is the version the upgrade installs.
- Versions are compared as semantic versions, so `v2.2.18` is newer than
  `2.2.17`, and a prerelease such as `2.2.18-beta.1` is older than `2.2.18`.
- When either version cannot be parsed, the panel says the versions could not be
  compared instead of claiming the CLI is up to date.
- A failed check does not affect profiles or command execution; the card shows
  the reason and you can retry.
- This makes one outbound HTTPS GET per uncached check to the public release
  bucket. No profile, token, or command output is sent.
- Upgrading replaces the mopheus binary on disk, so the panel asks first, blocks
  command execution while it runs, allows one upgrade at a time, closes the
  child's stdin so a prompt cannot stall the request, and kills the whole
  process group if it exceeds `upgradeTimeoutMs`.
- The upgrade runs in its own process group, so quitting DSH mid-upgrade does not
  interrupt the install; the panel will report a failed request, and the version
  shown after a restart reflects what was actually installed.

## Configuration

The bundle's patch row can override the binary, timeout, and update behaviour:

```yaml
- insert:
    - id: dsh-mopheus
      name: dsh-mopheus
      config:
        binary: /Users/you/.local/bin/mopheus
        timeoutMs: 120000
        manifestUrl: https://mopheus.obs.cn-north-4.myhuaweicloud.com/tools
        overviewCacheTtlMs: 60000
        upgradeCheckTtlMs: 600000
        upgradeTimeoutMs: 300000
```

`MORPHEUS_BIN` is a convenient environment-variable alternative for the binary.
`overviewCacheTtlMs` caches `/api/dsh-mopheus/overview` per profile in memory
(default 60 000 ms; 0 disables caching, capped at 24 h, bypassed with
**Refresh**).
`manifestUrl` is a **base** address, exactly like the CLI's `--manifest-url`: the
plugin appends `/mopheus/version.json` to it. It defaults to the release bucket
the CLI itself uses; override it if that location changes or if you run an
internal mirror. `upgradeCheckTtlMs` is the manifest cache lifetime in
milliseconds (0 disables caching, capped at 24 h). `upgradeTimeoutMs` bounds one
`mopheus upgrade` run (default 300 000 ms, minimum 1 000 ms, capped like
`timeoutMs`).

## Local checks

```sh
cd plugins/dsh-mopheus
node --test
```

The tests cover argument splitting and quoting, profile validation, invocation
construction, version parsing, timeout clamping, binary resolution, the
success/failure shapes of the CLI runner, semantic version comparison, manifest
parsing and caching, the upgrade runner (exit codes, timeout, process-group
cleanup, closed stdin, `--manifest-url` pass-through), and the client module's
slot registration, locale key parity, and theme-token-only styling.

## Verification status

Verified against the running DSH Web GUI: the bundle installed with
`application: applied`; live Client Inspect shows `sidebar.panellist` id
`dsh-mopheus` (order 15) and the `main` key `dsh-mopheus`, both active;
`GET /api/dsh-mopheus/state` returns the four profiles, the CLI version, and the
active profile; `POST /api/dsh-mopheus/run` returns exit code, stdout, and
stderr, rejects `--profile` inside the command with HTTP 400, and rejects a
non-JSON content type with HTTP 415.

Verified in a Node process against the real CLI and the real release manifest:
the upgrade check returned installed `2.2.17`, latest `v2.2.18`,
`updateAvailable: true`, in 385 ms uncached and 15 ms from cache.

Not verified: a real `mopheus upgrade` has never been executed through the
plugin — the route is exercised only against fake CLIs in the test suite, and a
real upgrade would replace the installed binary. The rendered panel, light and
dark appearance, the sidebar icon at its real size, the click-through from the
icon to the panel, and the Plugin Manager detail page are also unverified,
because this environment has no browser control.

After changing the Host half (`src/index.js`, `src/morpheus.js`,
`src/upgrade.js`), restart DSH so it loads a fresh module generation; the
browser half is picked up on a page refresh. The upgrade routes are therefore
not live until that restart.
