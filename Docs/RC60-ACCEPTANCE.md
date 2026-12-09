# RC.60 integrated acceptance — RC.43–60

Target: Bitburner 3.0.2 (5b36fe2). This is a release candidate. Do not infer live success from Node CI, a script's exit, a capability flag, static RAM or an eight-check snapshot. Keep the 26 work gates and their recorded acceptance scope.

## A. Current account — safe smoke test

Export a save using the game's UI. Record game build, current BAF version, Home RAM and active profile. Close Dashboard/Shell and manual diagnostics or Booster jobs. Do not delete state, journals or unrelated scripts. The owner has not authorized a reset, additional spending or a new profile.

Run each command individually; wait for its script to finish before launching the next. On an installation older than RC.45 use `baf update`, not the new `baf upgrade` alias. Replace REVIEWED_SHA below with the exact RC.60 merged commit only after its main CI succeeds.

```text
home
baf version
baf health
baf update --check --ref REVIEWED_SHA
baf update --ref REVIEWED_SHA
```

The updater may restart the saved managed profile if it was active. If it reports a resume failure/capacity limit, inspect status and health before deciding on further action; do not blindly restart. Do not assume tools were refreshed by the runtime update.

After completion:

```text
baf version
baf check
baf acceptance
cat /BAF/acceptance-report.txt
cat /BAF/performance-report.txt
baf income 120
```

When the income measurement reports COMPLETED:

```text
cat /BAF/income-report.txt
baf health
```

Send complete terminal output and reports. If a diagnostic cannot fit in Home RAM, record the exact RAM requirement and available RAM, then try the individual diagnostics (status, health, performance) separately; never stop workers just to fabricate a pass. Stale reports must not be reused. Acceptance report version/time/epoch must match this test; `coherent=false` invalidates the snapshot. RUNNING/FAILED income is not completed evidence. Record the same version and reset epoch with each separately run test.

## B. Evidence checklist

| Gates | Required live evidence beyond the snapshot |
|---|---|
| 1, 3 | Actual admission under contention, contract lease and worker restoration; general Manager placement/migration remains a separate implementation gap |
| 2, 4 | Completed comparable income windows, actual HWGW/normal transitions and productive investment decisions under the authorized policy; no conclusion from utilization alone |
| 5, 19 | Preserve existing Booster and 30-type contract acceptance; re-test regressions separately when needed |
| 6 | Available Darknet: inspect topology, explicit bounded discovery/cache collection and recovery; unsupported puzzles remain a gap |
| 7 | Explicit bounded IPvGO play on a disposable or owner-approved board; measured completed match counts and comparative win rate |
| 8 | Paper/watch first; live trades and outstanding-order cases only when explicitly authorized, no forced liquidation |
| 9, 10, 16 | Unlocked Singularity, invitation/work continuity, authorized purchases, reset and callback on a disposable save, actual BitNode completion/transition separately |
| 11–15 | Unlocked APIs plus actual corporation staffing/profit, gang recovery, Bladeburner action/skill, sleeve task and Stanek charge evidence; do not enable advanced mutations by default |
| 17 | Owner scope decision: supported API cannot play Infiltration automatically; manual guide only |
| 18, 22, 23 | Actual controlled maintenance and recovery, source rollback/reapply on disposable save where appropriate; distinguish source from game state |
| 20 | Dashboard/Shell reciprocal navigation, Help, real errors, negative monetary style, RAM labels, filters and links |
| 21 | Clean 8 GB profile, measured bootstrap RAM, actual remote income and managed handoff without duplicate controller; separate save, do not reset current account |
| 24, 25 | CI/CodeQL, manifest and reviewed docs |
| 26 | Current account acceptance report, process ownership, profile continuity and positive measured income; retain historical scope |

## C. Capability-based inspection

Use `baf capabilities` and the new `modules` field in the acceptance report to choose available tests. A LOCKED or UNKNOWN API is blocked, not failed or passed. An AVAILABLE flag is only an access estimate; the required membership/account and runtime APIs must still be verified. DISABLED and ON_DEMAND are not errors. WAITING_RAM is not proof of functional acceptance. For eligible modules start with `--check` (augmentation uses `--status`); any mutation or reset test is separately authorized. No automatic gate closure is performed.

Record results in TEST-RESULTS.md and update FINAL-CLOSURE.md only when evidence supports the original criteria. Remaining code gaps and locked features are not waived by this checklist.

## Schedule persistence and invalid RAM regression

On a disposable save only, exercise an interrupted schedule write and verify Supervisor remains active, existing income workers survive, new admissions pause, acceptance reports a fresh admission failure, and verified persistence restores normal scheduling without replaying an action. Record actual Home RAM during bootstrap handoff. Never corrupt the original save. Node regression tests do not certify this scenario.
