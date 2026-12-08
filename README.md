# Bitburner Automation Framework (BAF)

**BAF by Soner Taşcı — v1.0.0-rc.17 (release candidate)**

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE) · [Star / Watch / Fork on GitHub](https://github.com/sonertasci/bitburner-automation-framework) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

Independent community software. RC.16 passed 30/30 actual game-generated contract types and the actual RC.16 → RC.15 → RC.16 source rollback/reapply cycle. RC.17 consolidates resource ownership, RAM admission, HWGW migration and booster recovery changes for live acceptance. Clean-save, reset, advanced automation and comparative performance acceptance remain incomplete. See [closure matrix](Docs/FINAL-CLOSURE.md).

Modular automation for Bitburner 3.x. Target game build: 3.0.2 (5b36fe2). Node tests are not in-game tests. Review [PROJECT-CONTRACT.md](PROJECT-CONTRACT.md), [ROADMAP.md](ROADMAP.md), [TEST-PLAN.md](TEST-PLAN.md), [TEST-RESULTS.md](TEST-RESULTS.md) and [CHANGELOG.md](CHANGELOG.md) before deploying.

[![CI](https://github.com/sonertasci/bitburner-automation-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/sonertasci/bitburner-automation-framework/actions/workflows/ci.yml)

BAF is a JavaScript/Netscript automation framework for the Bitburner programming game. It includes adaptive HWGW batching, cloud server management, coding contract solvers, stock and Hacknet management, a dashboard and a terminal console. Advanced modules are gated by game capabilities and opt-in policies. Not affiliated with the Bitburner developers.

[Installation](Tools/Installer/README.md) · [Releases](https://github.com/sonertasci/bitburner-automation-framework/releases) · [Issues](https://github.com/sonertasci/bitburner-automation-framework/issues) · [Release and discovery guide](Docs/PUBLISHING.md)

## Developer checks

Node.js 22 or newer; no dependencies needed.

```sh
npm run manifest
npm test
```

## Existing installation (recommended beta test)

For standard deployment, use the reviewed `main` branch of `sonertasci/bitburner-automation-framework` after required GitHub Actions and CodeQL checks pass and the pull request is merged. Existing players do not need to run a local release script. Close BAF dashboard, shell and manual jobs/boosters. Preserve the game save before testing. Do not delete `/BAF/State` or journals.

In the game terminal (after the deployment succeeds):

```text
home
baf version
baf health
baf update --check
baf update
baf version
baf audit
baf health
baf status
baf performance
```

The updater stages and checks the source manifest, journals changes, and attempts to resume the saved managed profile. If update/resume fails, stop and inspect output; do not blindly restart or reset. Use `baf rollback --list`, `baf rollback --check`, then `baf rollback` (confirmation required) when appropriate. Rollback covers framework source changes, not game actions. The old updater can fetch this candidate by commit SHA; it cannot parse beta tags. Installer/updater/rollback tooling is distributed separately from the framework payload; do not assume `baf update` refreshes the tools themselves. See the manifest `tools` section. Only refresh tools from the same reviewed commit after core smoke tests.

## Live acceptance

RC.15 dummy-contract run: 29/30 accepted, one Hamming decoder failure before submission. RC.16 corrects the decoder's padded-block and numeric-domain assumptions; RC.16 live retest accepted all 30 types; the catalog acceptance gate is closed. Actual source rollback from RC.16 to RC.15 and reapply with saved-profile restart also passed. This is not exhaustive correctness or Stable certification.

See [test results](TEST-RESULTS.md) for recorded evidence and [live test tools](Tests/Live/README.md) for the separate dummy-contract acceptance harness. The harness requires a disposable save, explicit confirmation and stopped BAF services. It is not distributed by the runtime updater. A successful snapshot or income window does not certify the complete contract.

## Fresh install

After publication, download installer from the reviewed commit rather than a moving branch. See [Tools/Installer/README.md](Tools/Installer/README.md). On a low-RAM home, use `run /Core/Bootstrap/bootstrap.js` directly (the `baf` dispatcher itself may not fit). Stop the starter worker before `baf start`. Full 8 GB clean-profile compatibility is not yet verified.

## Progression controls

`baf start` preserves the stored profile. Spending and live trading remain opt-in (`--invest`, `--live-stock`); `--advanced` enables scheduled programs/backdoors. New `--progression` enables the bounded periodic gang recruitment, Bladeburner recovery, sleeve recovery, Stanek charge and faction join/work tasks, subject to capabilities and RAM. Do not enable these on the initial smoke test. If BAF is already running, `baf stop` then `baf start --progression` explicitly enables this group while preserving other saved flags. This may change in-game membership, work and tasks; use only when desired. Automatic augmentation reset is separately opt-in in beta.5; no automatic BitNode reset is included.

Read-only commands: `baf progression`, `baf infiltration`, `baf darknet --check`, `baf audit`, `baf capabilities`, `baf doctor`. Darknet cache collection and bounded exploration are explicit (see beta.6 below).

## Scope

`Core/`, `Manager/`, `Booster/`, `Worker/`, `Analyzer/`, `Tools/`, `Tests/`, `Docs/` retain their existing casing and canonical paths. BAF is licensed under the [MIT License](LICENSE), copyright Soner Taşcı. Third-party rights and game assets are not granted by this license.

### Beta.2 candidate
Includes UI improvements and bounded progression/economy changes. See ROADMAP.md for unfinished features and TEST-PLAN.md for live acceptance. Corporation office maintenance is explicit (`baf corporation --maintain`); it does not found or expand a corporation. No automatic reset is enabled.

### Beta.3 partial candidate
Existing profiles unchanged. Optional `batch.adaptiveQuotas: true` in `/BAF/State/config.txt` enables experimental timing-demand allocation (merge into existing JSON; do not replace other settings). It can change quotas and restart affected batch assignments; benchmark before/after, revert to false if throughput falls. `baf gang --manage` and `baf sleeve --train-idle` are explicit one-shot actions, not enabled by default. Gang task selection is heuristic; no equipment purchase, ascension or warfare. See roadmap for remaining work.

### Beta.4 — core resource and spending checkpoint
The cloud process plan counts parent processes and observed non-BAF cloud processes in the configured ceiling. Existing assignments may restart once after upgrading. Shared synchronous purchase guards protect the current reserve and safety locks for cloud, Hacknet (including hash investment), live stock, augmentation and home upgrades. Existing opt-in settings are unchanged. The ceiling is a snapshot, not a guarantee against external jobs launched later. `baf update` defaults to `main`; pinned refs remain optional. See ROADMAP.md for remaining work.

### Beta.5 — faction and augmentation progression

Existing saved profiles are not changed. `baf faction --check` reports invitations and a reachable reputation target. `--auto` joins non-city factions by default; city joining is opt-in via `automation.cityFactionGroup` (`none`, `west`, `east`, `volhaven`). Existing player work is preserved by default; `autoSwitchFactionWork` only allows switching matching previously recorded BAF faction work after its reachable targets are satisfied. It cannot distinguish a manual restart of exactly the same work. Donations are explicit and reserve-guarded. `baf aug-purchase --check` is read-only; `--apply N` explicitly buys up to N items (1–50), recalculating prices and prerequisites. The planner prioritizes expensive reachable dependency chains heuristically; The Red Pill remains manual.

To schedule automatic purchases, both the saved profile (`baf stop`, then `baf start --augmentations`) and `automation.autoPurchaseAugmentations: true` are required. Automatic NFG purchases default off. Optional JSON config keys (merge into `/BAF/State/config.txt`, do not overwrite other settings): `augmentationBudgetFraction` (default 0.05 per pass), `augmentationMaxPurchases` (default 5), `augmentationResetMinimum` (default 10), `autoNeuroFlux`, `autoSwitchFactionWork`, `cityFactionGroup`.

`baf augmentation --status` is read-only, `--prepare` acquires safety locks and liquidates positions; outstanding stock orders or unknown stock access block preparation. `--cancel` clears the lock and disarms any pending resume record. **Do not test a reset on a valuable save without an export.** `baf augmentation --install --yes` requires Singularity and a managed profile, performs preparation, persists a same-BitNode profile recovery record and requests installation with a home callback. Automatic installation additionally requires `baf start --auto-reset` and `automation.autoInstallAugmentations: true`; it is disabled by default. Reset and resume have mock coverage but no live reset acceptance yet. Recovery can be deferred by insufficient RAM; the saved profile is restored and `baf start` can resume later. `--install` without `--yes` cannot reset. Disable auto reset in config before retrying or cancelling a failed reset if you do not intend another attempt. No automatic BitNode transition.

The performance analyzer reports the actual configured cloud process ceiling and observed parent wave quotas instead of the old equal-share estimate.

### Beta.6 — Darknet, IPvGO and capability diagnostics

`baf augmentation --status` distinguishes unavailable Singularity, disabled policy/profile and unverifiable stock state; it does not install or liquidate. The actual API exception is included where available; unknown orders still block resets. The command intentionally does not import high-RAM Singularity augmentation calls, so pending counts are not read. `baf status`, Dashboard Modules and Shell share status priority and reasons.

`baf darknet --check` is read-only. `baf darknet --explore 2` explicitly requests bounded in-game exploration and cache collection (maximum two child launches per visited host, depth 0–2, cooperative three-minute deadline; an in-flight game API call may overrun). Uses existing per-script sessions or the game's empty-password model; other puzzle models remain manual. Cache rewards can cost karma. Do not update, stop or reset BAF while exploration is running. Remote worker lifecycle on network mutation is not yet verified. No default background exploration.

`baf ipvgo --check` reads the board. Existing `--play N` and `--cycle N` remain explicit, bounded and now reject a duplicate local manager; improved group-connection and threat scoring. No measured win rate yet.

### Advanced progression (beta.7)
`baf corporation --manage`, `baf gang --develop`, `baf bladeburner --manage`, `baf sleeve --manage`, `baf stanek --layout` (empty gift only) or `baf stanek --manage` are explicit, bounded actions. `--check` remains read-only. They require the relevant game API and membership/gift. For periodic expanded management, merge `{"automation":{"advancedManagement":true}}` into the existing `/BAF/State/config.txt` (preserve all other settings), enable the progression modules in the saved profile using `baf start --progression` when stopped, and start/restart Supervisor. Existing profiles are not rewritten by the updater. These modes may spend game cash or company funds and choose tasks; they are not enabled by default. No automatic BlackOps, gang warfare, corporation founding, industry/product creation, or destructive Stanek layouts. `baf augmentation --status` reports locked order-book access instead of an API stack trace; automatic reset remains blocked when order state cannot be verified. Ordinary updates: `baf update`.

### Beta.8 progression and contract tools
- `baf progression --check`: source-file goals and daemon readiness; never resets the game.
- `baf infiltration --check`, `baf infiltration --cash 1`, `baf infiltration --rep 1`: read-only difficulty-filtered reward-per-clearance estimates, not actual success rates.
- `run /Manager/Contract/contract-solver.js --check`: read-only live type coverage.
- `baf corporation --product`: explicit opt-in, bounded product creation only for existing profitable corporations. Requires Corporation access. Never removes existing products.

### Beta.9 contracts and health
`run /Manager/Contract/contract-solver.js --check` reports runtime names without solving or submitting contracts, including previously blocked entries. All 30 known 3.0.2 contract names now have implementations; actual game acceptance remains pending for the new types. Invalid failed-attempt ledgers stop automatic submissions; investigate the file rather than deleting it blindly. Health, Dashboard and Shell flag duplicate managed services. See TEST-PLAN for remaining acceptance. Existing saved profiles and spending/reset defaults are unchanged.

## Beta.10 explicit advanced commands

Read-only: `baf darknet --hints`. On an expendable save, `baf darknet --watch 2 3` runs three bounded passes with topology refresh and rotation. `--explore 4` permits deeper bounded traversal. Only existing sessions and empty-password game models are supported.

Opt-in actions (never enabled by this update): `baf corporation --research`, `baf gang --warfare` (one-pass risk decision, can lose members; `--peace` disables it), `baf bladeburner --blackop` (explicit, may advance the game), `baf sleeve --faction CyberSec hacking`, `baf stanek --fill` (adds fragments, preserves existing ones). Test on a disposable save with unlocked APIs.

### Beta.11 resource policy
New cloud assignments are optimized jointly while valid running assignments remain unchanged. `baf performance` reports configured process budget, parent wave allocation, observed processes and free RAM. Optional shared cash-window settings are documented in `Core/Resources/README.md`; disabled by default. For real throughput use `baf income 300` and `cat /BAF/income-report.txt` after completion.

## RC.1 acceptance checkpoint

On the current working save: `baf update`, `baf acceptance`, `baf rollback --list`, `baf rollback --check`. These are diagnostics except for the explicit update. Acceptance writes `/BAF/acceptance-report.txt`; it does not buy, reset, stop, or restore anything. PASS refers to the sampled check only. Contract registration does not prove each answer is accepted. A fresh save with insufficient RAM is PENDING, not a failed install.

Before an actual rollback or reset, export a separate disposable save. Do not reset your working account just to validate BAF. See TEST-PLAN.md for the gated sequence. The original master contract was reconstructed, and unresolved functional items remain in ROADMAP.md. MIT was approved for BAF in RC.4; third-party provenance still requires review.

## RC.2 publication and optimization diagnostics

Run `run /Manager/Hacking/cloud-batch-manager.js --check` on home to compare the preserved target plan against a globally optimized one-to-one assignment at current quotas. Model estimates do not include restart/preparation cost; this check never reassigns workers. The GitHub tag-driven draft release and optional project website workflows are documented in [Docs/PUBLISHING.md](Docs/PUBLISHING.md). `baf update` does not publish a GitHub release or registry package.

### RC.3 — quota ROI and advanced strategy checkpoint
`run /Manager/Hacking/cloud-batch-manager.js --check` now compares an exact discrete redistribution of batch-wave slots across the currently selected unique targets. It also reports the previous fixed-quota assignment comparison. These are model estimates, not a full global optimum or measured income. The optional `batch.globalQuotas: true` uses the joint target/quota model on a cold fleet only when the estimated gain is at least 5%; it does not deliberately interrupt an active wave to optimize. Existing quota reservations are retained on an unchanged fleet; topology/budget changes can trigger ordinary reassignment. Keep the process ceiling unchanged when comparing throughput. Merge the key into existing `/BAF/State/config.txt`, never replace the whole config. `baf income 300` provides a measured comparison.

`automation.advancedStrategy: true` is a separate opt-in for existing advanced management modes: bounded Corporation research and product development, idle Sleeve reputation goals when Singularity is available, non-destructive Stanek filling, and a Bladeburner high-chaos advisory. No automatic BlackOp, warfare, destructive layout, reset or BitNode transition is enabled by this flag. Real unlocked API testing remains required. See Docs/COMPARISON.md and Docs/LIVE-ACCEPTANCE-RC3.md.

## RC.4 — community and ROI validation
MIT is selected. See [Contributing](CONTRIBUTING.md), [Security](SECURITY.md), [Governance and brand](Docs/GOVERNANCE.md) and [ROI validation](Docs/LIVE-ROI-RC4.md). The canonical GitHub owner is `sonertasci`. `--joint-check` is read-only and does not activate a new runtime strategy.

## RC.5 joint ROI trial

Existing profiles and default settings are unchanged. On a disposable save, follow [the live ROI guide](Docs/LIVE-ROI-RC4.md): set `batch.globalQuotas: true`, keep the same process budget, and explicitly run `baf restart`. Look for `Cold-start joint ROI plan selected` in batch manager logs; the candidate must show at least 5% modeled gain and fit the configured process ceiling. No live rebalancing is initiated. The estimated gain is not measured throughput. Disable the setting and restart to return to baseline.

### RC.6 resource planning
Ordinary money-mode Hacknet investments now use the common marginal cash ROI planner. First-node bootstrap, full mode and hash mode retain their existing policy. The shared spending port remains opt-in. Global cross-module priority execution remains future work.

### RC.7 — Darknet recovery
`baf darknet --service 2` explicitly starts continuous in-game exploration with bounded retries; stop this manual service before updating or resetting. Default behavior is unchanged. Existing sessions and empty-password puzzles are supported; other puzzle models and persistent supervisor recovery remain open.

### RC.8 — advanced strategy
The optional `automation.advancedStrategy` policy adds unsafe Gang warfare disengagement during management, Bladeburner Diplomacy with 50/25 chaos thresholds, and Market-TA.II pricing for researched Corporation divisions. Requires unlocked APIs and relevant management modes; no automatic BlackOps or warfare activation.

### RC.9 — recovery and work coordination
Supervisor retry backoff is saved separately in `/BAF/State/supervisor-retries.txt`, scoped to the current augmentation epoch. Backoff is cleared after five minutes of continuously observed running; unknown or invalid state blocks startup rather than being silently deleted. Faction and Bladeburner actions check for conflicting work where APIs permit, with installed Blade's Simulacrum exception. This does not automatically start a stopped supervisor or run while the game is closed. Full cross-module ROI/RAM arbitration remains unfinished.

## Remaining live acceptance
Development and hosted CI are separate from gameplay acceptance. Complete clean 8 GB installation, actual rollback, augmentation reset/resume, unlocked advanced modules, sustained HWGW/ROI benchmarks, Darknet continuous exploration, IPvGO strategy and recovery/stability testing on disposable saves before a stable release. See [ROADMAP.md](ROADMAP.md) and [TEST-PLAN.md](TEST-PLAN.md). Each release candidate must keep README, version, manifest, changelog, roadmap and test results consistent.

### RC.10 — reset readiness
Validate the saved resume profile before reset and recheck the authorized queued augmentation threshold immediately before installation. `baf progression --check` remains read-only; BitNode transitions remain manual. No reset or spending policy is enabled by this update. Live reset and recovery tests remain deferred.

### RC.11 — spending coverage
TOR and darkweb program purchases now use the common cash reserve and optional shared spending window; program prices are refreshed immediately before purchase. Existing explicit/scheduled authorization is unchanged. If `baf update` says up to date immediately after a merge, check `baf version` and use `baf update --ref FULL_REVIEWED_COMMIT_SHA` with the actual reviewed 40-character SHA. Raw branch cache can lag; this workaround is not an automatic cache fix.

### Updater reliability (next delivery)
The separately distributed updater now uses a unique query for mutable main manifest requests and reports the version/ref even when no changes are found. Pinned commit updates remain preferred; payload checksum verification still rejects inconsistent branch downloads. Refresh the updater tool separately from a reviewed commit at the next consolidated deployment.

### Unreleased — periodic recovery
Failed periodic launch attempts now share persisted exponential backoff; successful launches clear their retry state and keep the normal schedule. This tracks launches, not task completion.

### RC.12 — consolidated recovery and updater improvements
PRs #15–#20: updater cache mitigation, optional scheduled Darknet exploration, recovery diagnostics, periodic launch backoff, persistent exploration rotation and cooperative worker cancellation. See [Darknet supervision](Docs/DARKNET-SUPERVISION.md) and [worker lifecycle](Docs/DARKNET-WORKER-LIFECYCLE.md). Existing profiles are preserved. The updater is a separately refreshed tool; a normal runtime update does not replace it. Live acceptance remains pending.

## RC.14 — coordinated resource policy integration
Shared cash admission now respects extra reserves and a reduced fresh-surplus fraction. Stock uses the configured capital ceiling and fresh purchase quote; cloud purchases refresh prices. REP/XP use common worker RAM admission and command reserve; XP rechecks after copying. No new automatic investment or booster activation. Comparable cross-module ROI ranking remains open.

### RC.14 — live HWGW rebalancing
Optional `batch.liveRebalance` selects one idle-wave host every five minutes for a currently unassigned target, requiring >=10% modeled gain and positive 30-minute net return after a conservative preparation allowance. Defaults remain off. Actual realized return and wave-boundary availability require game testing.

### RC.14 — coordinated investment feedback
Opt-in `resources.coordinatedRoi` compares fresh money-mode Hacknet and Cloud offers by modeled payback. Cloud uses sampled direct hack revenue and a conservative 25% RAM scaling assumption; bounded recent history can miss jobs. No stock forecast is treated as guaranteed cash flow. Samples and offers are reset scoped, not a transactional global auction. Existing defaults unchanged.

- RC.14: coordinated live migration requires fresh matching cloud revenue and observed/model ratio >= 0.5; unstable observations invalidate the sample. Coordinated cloud investment permits one cheapest affordable bootstrap purchase on an empty fleet and rejects revenue from a different RAM inventory. Existing opt-in defaults unchanged; live acceptance and full arbitration remain open.

- RC.14: coordinated hash production investments use observed cash conversion and calibrated Formulas.exe marginal output; unknown models defer production purchases while bootstrap and essential cache remain guarded. Live stock purchases reserve the best fresh affordable productive offer rather than treating forecast returns as guaranteed income. Paper trading and exits unchanged. Full transactional arbitration and live acceptance remain open.

- RC.14: shared synchronous spending admission preserves the best fresh productive offer for non-ROI purchases, revalidates productive bids against the final quote and current competing offers, and retains optional shared port budget. All callers of the shared helper benefit when coordinated ROI is enabled. This is not a transaction across unrelated scripts, corporate funds or global RAM; those remain outside this policy. Existing defaults unchanged.

- RC.14: optional `resources.coordinatedRam` lets Supervisor reclaim only tagged opportunistic BAF home-share workers when an eligible manager can actually fit after reclamation; fresh RAM is checked before launch. Default off; no manual job, booster or HWGW interruption. Full network-wide RAM arbitration and live validation remain open.

### RC.14 acceptance and opt-in policies
This candidate consolidates PRs #22–#28 without a separate RC.13 deployment. Existing saved profiles and default settings remain unchanged. First validate the ordinary update, audit, health and acceptance snapshot. To test coordinated investment or home RAM separately, merge `resources.coordinatedRoi: true` or `resources.coordinatedRam: true` into the existing configuration, preserving all other values; restart managed services for settings read at startup. Optional `batch.liveRebalance` remains off by default. Use an exported save and observe each policy separately before combining them. Network-wide RAM arbitration, complete cross-process priority arbitration and actual game acceptance remain open. No stable release claim.
