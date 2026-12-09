# Current acceptance — RC.74

Use [RC.74 integrated acceptance](Docs/RC74-ACCEPTANCE.md) as the active runbook. All older sections below are historical; do not follow their obsolete deployment instructions over the current runbook.

# Beta.1 acceptance plan

## Before publish
- Node 22: `npm run manifest && npm test`; check manifest reproducibility and syntax.
- Review changes against source commit `4720d0784a7f289e49b55393be8ac2eb0f05c777`.
- Keep a game-save export, original ZIP and immutable original Git commit. Publish candidate to a separate branch first.

## Existing account smoke test (do not reset)
1. Record `baf version`, `baf status`, `baf health`, `baf performance`, `baf income 600`. Close active manual tools and boosters before update; wait for measurement to finish. Record the active profile.
2. `baf update --check --ref COMMIT_SHA`, review paths/version. `baf update --ref COMMIT_SHA`, wait for final result. No second update while running.
3. `baf version`, `baf audit`, `baf doctor`, `baf health`, `baf status`, `baf performance`. Expect beta version, valid canonical paths, one managed supervisor if previously active, unchanged profile flags and no unexpected purchases/reset.
4. Run `baf income 600` under comparable conditions. Record income, RAM and security/preparation. Verify process counts and HWGW targets, no stale legacy workers, no repeated restarts. No performance gain guaranteed.
5. Read-only `baf progression`, `baf infiltration`, `baf darknet --check`, `baf capabilities`. Locked capabilities must warn without mutations. Open dashboard/shell separately; verify closure and commands.
6. Test new `--progression` group only on a suitable backed-up save after smoke pass. Check each eligible module and preserve existing work and healthy sleeves. Corporation remains check-only. Avoid live trades, city joins, cache claims or resets until explicitly selected.
7. Test rollback on a disposable save: `baf rollback --list`, `baf rollback --check`, `baf rollback`. Verify old version, profile and health. Source rollback does not undo game mutations.

## Clean-save / capability matrix
- Separate disposable BN1 game save with 8 GB, no tools, no cloud, no unlocks: fresh installation, bootstrap, basic worker, then managed start when RAM permits. Verify actual Netscript RAM, static/dynamic RAM errors and unavailable API handling.
- Formulas unavailable vs available; cloud empty vs heterogeneous cloud sizes; verify wave limit and target ownership.
- Separate unlocked game saves for Singularity, gang, corporation, Bladeburner, sleeves, Stanek, IPvGO, Darknet and stock. Exercise check mode first, explicit mutation second. Verify actual API signatures for target game build.
- Interrupted update with pending journal; rollback; process conflicts; augmentation reset only on disposable save. Record evidence for all scenarios.

Release acceptance requires actual game evidence, not just Node mocks.

## Beta.2 acceptance additions
- Dashboard → Shell → Dashboard; no duplicate shortcuts or lingering UI processes, adequate command RAM.
- Income axes and actual sample times, negative stock values red, RAM totals and free values.
- Search by host/script/PID/thread; group drilldown, pagination, sorting; protected processes remain protected.
- Check supervisor launch/error records against terminal; never treat launch as successful completion.
- On an unlocked corporation test save, verify read-only check and explicit office maintenance, reserve and actual API return values. Verify faction work fallback, augmentation reserve and Stanek ordering on eligible saves.

## Beta.3 additions
- Update by commit SHA, verify version, audit, health and saved profile recovery. Compare `baf income 300` and `baf performance` after warmup with default and optional adaptive quotas under identical conditions; inspect quota churn, timing and failed launches. Restore default if unstable.
- In eligible saves only: check Gang and Sleeve read-only modes before explicitly applying new modes. Verify no purchases, ascensions, warfare or changes to productive sleeves.
- Verify IPvGO legal moves and compare win rates across equal opponents/board sizes; verify stock reserve under live trading only with authorization.

## Beta.4 checkpoint
- Existing profile: `baf update --check`, `baf update`, `baf version`, `baf audit`, `baf health`, `baf status`, `baf performance`. Verify managed services resume; batch worker protocol changes from 13 to 14, allowing one reassignment cycle.
- Compare planned and actual cloud process counts after workers settle; verify external scripts are preserved and that their presence reduces new allocations. Check normal-worker fallback on a clean profile without Formulas.exe.
- Verify purchase reserve and lock behavior for opted-in investment managers; test live stock and augmentation/home upgrade only when authorized. Do not reset the save for this checkpoint.

## Beta.5 live acceptance
1. On the current BN1 save, deploy via `baf update`, then `baf version`, `baf audit`, `baf health`, `baf status`, `baf performance`, `baf augmentation --status`. Confirm the two new scheduled modules remain disabled and stock state is unchanged by status.
2. On a separate exported test save with Singularity: verify `baf faction --check` and `baf aug-purchase --check` do not mutate state. Exercise city policy with competing invitations; default none must preserve city choice. Confirm existing non-BAF work survives an auto faction pass.
3. Test purchases with missing prerequisites, duplicate faction offers, price increases, insufficient funds and NFG opt-in. Check both profile and config gates for scheduled purchase/reset.
4. Test reset preparation with existing stock positions, pending orders, unavailable TIX and no WSE account. Orders/unknown state must block; no reset without explicit `--yes` or enabled config+profile+threshold.
5. Only on the separate save, install queued augmentations with confirmation and verify the callback restores profile in the new augmentation epoch. Validate low RAM fallback, stale/cross-BitNode records, repeated callback, cancellation, and interrupted preparation. Restore original save afterward. Do not enable auto reset on production before these checks.

## Beta.6 acceptance
- `baf update`, `baf audit`, `baf health`, `baf status`, `baf augmentation --status`: ensure locked Singularity is explicit, stock error is actionable, and no reset/purchase occurs. Compare status reasons with Dashboard/Shell.
- `baf darknet --check`, `baf ipvgo --check`: read-only. On a disposable save, explicitly run `baf darknet --explore 1` (may consume caches and karma); verify worker launch, timeout and unsupported model reporting. Test IPvGO `--play 10` on a disposable board and duplicate manager guard; measure wins separately.

## Beta.7 acceptance
- Locked BN1: `baf augmentation --status` must describe order-book lock without invoking `getOrders`; automatic reset remains blocked. `baf status` should identify locked advanced APIs. Existing active services remain unchanged.
- Unlocked nodes: check each advanced command before explicit management. Verify company expense buffer, actual office/warehouse spending, product and material sales, gang purchases and ascension, Bladeburner action and skill selection, sleeve recovery/purchases, Stanek empty layout and preservation of existing fragments. Verify automatic mode requires both profile and configuration. Run against an expendable save; no claim of in-game acceptance until evidence collected.

## Beta.8 live acceptance (pending)
- `baf progression --check`: owned Source-Files, next-node suggestion and daemon status; no reset.
- `baf infiltration --check` and `baf infiltration --rep 1`: evaluate game fields, ranking and locked/unavailable behavior; no travel or reward claim.
- `run /Manager/Contract/contract-solver.js --check`: confirm runtime type coverage, no attempts consumed. Test new solver types on dummy contracts in a separate save before declaring full acceptance.
- With Corporation unlocked, confirm `setJobAssignment` and `baf corporation --product` on a disposable save, checking funds, existing products, capacity and no unexpected purchase. Do not run `--product` on a production save unless desired.

## Beta.9 acceptance
- On existing save: `baf update`, `baf audit`, `baf health`, `run /Manager/Contract/contract-solver.js --check`. Expect 30/30 with no missing names. This proves registration only, not actual submission correctness.
- In disposable save, use game-created dummy contracts for both new types; verify answer accepted without consuming real contract attempts. Verify blocked entries visible and malformed ledger causes no submission.
- Duplicate managed service diagnostic: simulate in Node tests; do not deliberately start competing income services on production. Verify dashboard and shell health UI.
- Export save before any destructive acceptance test. Test bootstrap on a separate fresh 8 GB save; check actual script RAM, starter income, transition to full supervisor after RAM upgrade, then update/rollback and resume. Do not reset current account for this test.

## Beta.10 acceptance
- Existing save: update, audit, health, `baf darknet --check`, `baf darknet --hints` (read only).
- Disposable save: `baf darknet --watch 2 3`; verify rediscovery, changed adjacency and child cleanup.
- On unlocked disposable saves, test each explicit advanced command in README; verify game state and no unintended mutation. Do not enable warfare or BlackOps on the current save solely for testing.

## Beta.11 game checks
- Apply update, verify version, audit, health, status and performance report; inspect allocation and free RAM fields.
- Run `baf income 300`, then `cat /BAF/income-report.txt` after completion. Compare only equal measurement windows and comparable character/workload conditions. No guaranteed improvement.
- Shared spending budget is opt-in. Test separately on a backed-up game with a dedicated unused port and consistent service configuration. Verify current reserve, cap exhaustion, rejection of foreign port data and recovery after window expiry. Do not enable during a production-profile smoke test.
- Verify real unlocked APIs and runtime RAM; continue clean-save and reset/rollback acceptance separately.

## RC.1 gated acceptance
1. Existing save (non-destructive apart from normal update): `baf update`, `baf acceptance`, `baf rollback --list`, `baf rollback --check`. Review all FAIL/WARN/PENDING entries; do not apply rollback on this save just to test.
2. Disposable fresh save: follow installer README; record actual RAM of installer, bootstrap, command dispatcher and Supervisor; test starter income and transition after enough RAM. PASS only when actually observed.
3. Disposable copy of existing save: close manual tools; `baf stop`, `baf rollback --check`, `baf rollback` (confirm), `baf version`, `baf start`, `baf health`, `baf update`, `baf acceptance`. Check the original version, restored profile and files before updating again. Rollback only restores journaled source, not game actions.
4. Disposable copy on eligible nodes: test augmentation reset and its callback with explicit authorization and verified stock state; each unlocked manager in check mode before action; verify API calls, resources and outcomes.
5. Sustained throughput: run 300-second windows after warmup with identical profile/character and comparable targets; record process ceiling, income and UI responsiveness. Do not infer speedup from unequal windows.
6. Stable release gate: no unresolved agreed feature blocker, no unexplained health/acceptance failures, recorded actual clean-save and recovery evidence, license chosen by owner. Mock PASS does not replace these gates.

## RC.2
- On current save run `baf acceptance` and `run /Manager/Hacking/cloud-batch-manager.js --check`; confirm no jobs are stopped or started by the latter, record modeled baseline/candidate and proposed changes. Do not treat model estimates as realized income.
- Inspect draft release workflow on an authorized tag and Pages workflow only after repository settings and license review. Confirm asset checksums and live sitemap, record hosted results separately.

## RC.3 acceptance
Follow Docs/LIVE-ACCEPTANCE-RC3.md. Record both ROI estimates, keep defaults unchanged until a controlled comparative run. Verify advancedStrategy only on unlocked disposable saves; check research prerequisite ordering, occupied faction preservation, non-destructive Stanek and chaos advisory. Do not equate modeled ROI or mocked API with live acceptance.

## RC.4 gates
- See Docs/LIVE-ROI-RC4.md for baseline, cold-start quota opt-in and manual reset on an expendable save. Compare identical process budgets; record warm-up and lag.
- Test branch-only deploy and PR workflow before requiring protected main. External fork runs must use read-only permissions. Verify CODEOWNERS, templates and release/tag authorization in actual GitHub settings. See Docs/GOVERNANCE.md. No unreviewed PR execution in game.

## RC.15 remaining live acceptance — consolidated order

The existing account passed deployment, 42/42 audit, 8/8 acceptance snapshot, health, a 300-second income measurement, and rollback preview. See TEST-RESULTS.md. Do not repeat these unless a runtime change or failure warrants it.

1. Export the current game save and preserve an independent original. Use a disposable copy for mutation tests. Stop BAF and confirm no Supervisor, solver, or boosters remain; run the standalone [dummy-contract harness](Tests/Live/README.md). Record actual PASS/FAIL by type; all 30 runtime types must be tested. One sample per type is not exhaustive.
2. In the disposable RC.15 copy, check rollback journal, apply rollback with confirmation, verify old version, start saved profile, verify health, then reapply RC.15 and verify health and acceptance. Do not apply rollback on the original save.
3. In a separate fresh BN1 save, record installer/bootstrap actual RAM on 8 GB before starting. If a required script does not fit, record a failure of the 8 GB gate, not a pass after upgrading. Verify no Formulas requirement, starter income, and managed transition once sufficient RAM is available. Restore the original save afterward.
4. On suitable disposable unlocked saves, verify capability checks before authorized mutation, including reset/resume and advanced managers. Record actual API/RAM/behavior evidence. No new optional settings on the original account merely to test.
5. Record comparable performance windows, detailed UI evidence and outstanding functional scope from Docs/FINAL-CLOSURE.md. Stable remains blocked until agreed scope and actual acceptance criteria are satisfied.

### RC.16 completion record

Contract catalog acceptance completed: 30/30 on the actual game. Next perform disposable-save source rollback and reapply; then clean 8 GB installation. Do not repeat completed gates unnecessarily.

- RC.16 source rollback/reapply completed. Next: export and verify independent original save, then clean BN1 8 GB installer/bootstrap test. No fresh-game reset of the only save. Other recovery scenarios remain pending.

- Resource target ownership: on disposable BN1 with active cloud income, record target assignments; run adaptive XP with a reachable goal above current skill, confirm reserved target is distinct from scheduler and cloud targets and stop/restore succeeds. Confirm no unrelated workers killed. Repeat full mode separately with explicit approval and compare health and income after stop. Do not change production profile for this test.

- PR #38 live resource gate: after the integrated candidate is reviewed and installed, run baf performance and record RESOURCE OWNERSHIP status; verify no target overlap, invalid RAM or cloud budget violation. Repeat during adaptive XP and after stop/restore. Compare equal-duration income windows under comparable conditions; snapshot PASS alone does not certify global resource coordination.

### RC.17 consolidated BN1 acceptance
- Before update, on the unchanged RC.16 profile with no active booster/manual test, capture `baf performance` and `baf income 300`. Preserve an external save export. Note cloud inventory and any purchases, skill or settings changes that make income windows incomparable.
- Only after PR #38 final CI/security and merge: `baf update`, `baf version`, `baf health`, `baf acceptance`, `baf performance`; expect RC.17, healthy saved profile, 8/8 snapshot and RESOURCE OWNERSHIP PASS. If a failure is observed, preserve report and investigate before further mutation.
- After preparation stabilizes, `baf income 300` under comparable conditions. Compare measured hacking income, not portfolio valuation. Then exercise adaptive and full boosters separately on a disposable save with explicit test authorization; verify distinct targets, actual benefit, graceful stop and resumed income. No reset, live trading authorization, or default setting change during this gate.

- UI refinement acceptance: Shell at normal and resized game windows (internal output scrolling, pinned command bar and footer); Clear/quick button/input/select/link keyboard focus in BAF colors, no global game changes; Help and `help rollback` descriptions and unsafe command rejection; About on both pages, dynamic version and explicit link clicks, Back; Shell → Dashboard → Shell; retain existing filters and negative financial styling. Check only after reviewed runtime update.

- About portrait: verify monospaced ASCII layout, readable biography and no overlap at narrow viewport; no external image dependency. Check on Dashboard and Shell.

- RC.18: verify Modules has separate launch and observed runtime error columns; use an isolated test save and a harmless registered module error if available, never induce real losses or modify the only save. Verify negative finance values red when naturally observed; keyboard focus, help, About/ASCII and navigation in one UI pass. Record limitations of bounded runtime log visibility rather than asserting full crash capture.

- RC.18 revision: artwork-specific visual check deferred because both previews were rejected. Test functional About, links, help, layout and focus independently. Do not record portrait acceptance.

- RC.19: follow Docs/BOOSTER-ACCEPTANCE.md for graceful reports and backed-up disposable-save interruption tests. Do not repeat prior normal-mode snapshots without need. UI pending refinements and evidence remain tracked under item 20.

- RC.19 Booster operational scenarios completed; see Docs/BOOSTER-ACCEPTANCE.md and TEST-RESULTS.md. Do not repeat the normal modes or exact-PID full-mode interruption tests unless relevant code changes. Comparative opportunity cost remains in resource/economy validation; fresh-save and other recovery gates remain pending.

- RC.20: after reviewed merge, verify Modules does not report zero-failure cloud summaries as errors; positive failure classification covered by regression test (do not induce real failures on original save). Check colored help and help rollback parameter/default/example rendering. Existing sorted Processes and round-trip navigation passed in RC.19; no repeat unless affected. Link clicks, actual error observation and negative financial values remain separate live evidence.

- RC.20 corrected false-positive display and structured Help verified in game. Next deployment: verify bare Help title and unprefixed parameter labels; do not repeat unrelated UI scenarios. Genuine-error display, negative financial value styling and About link click checks remain pending live evidence; use nondestructive checks only.

- RC.21: regression coverage for changed Hacknet quotes, node limits, invalid operation identity and RAM reclaim accounting/identity. After deployment verify health, ownership and Shell labels; purchase-specific paths need eligible test-save investments and configured coordinated ROI/RAM. Maxed fleet alone cannot prove purchase admission; no forced spending in primary save.

## RC.60 integrated acceptance

Use [Docs/RC60-ACCEPTANCE.md](Docs/RC60-ACCEPTANCE.md) for the current-account update, evidence capture and separate disposable-save/capability-dependent tests. Do not infer a completed work gate from CI or static readiness.
