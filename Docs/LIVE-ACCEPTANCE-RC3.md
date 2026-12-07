# Actual game acceptance evidence and next tests

Game: Steam Bitburner 3.0.2 (5b36fe2). RC.2 on the existing BN1 save: update applied, 42/42 entry points, 30/30 contract names, eight snapshot checks passed, one supervisor, zero legacy/duplicate processes. Fixed-quota reassignment: 25 cloud hosts, 60 eligible targets, 25 assignments, 6397/6400 planned processes, $1.381t/s for both plans, 0 changed hosts. These are user-reported screenshots, not a repeatable benchmark. Beta.11 measured $1.310t/s hacking over 300 seconds. RC.1 rollback list/check succeeded; no rollback apply on this build. No certification.

## Current save, non-destructive
1. Deploy RC.3 then `baf update`, `baf acceptance`, `run /Manager/Hacking/cloud-batch-manager.js --check`. Record both model comparisons.
2. Run `baf income 300`; inspect `/BAF/income-report.txt`. If testing opt-in quotas, export a save first, merge `batch.globalQuotas: true` into existing config and use a controlled cold BAF restart on a copy; compare multiple 300-second windows after preparation. Same process ceiling. Set false to revert at a controlled restart. Record lag and target prep. No promise of a throughput increase.

## Reset on a disposable copy (before moving to fresh save)
- Export current save and keep a second untouched copy. Current BN1 has locked Singularity and order-book API, so automatic install remains blocked. A manual game UI install of the queued augmentations can test normal post-reset BAF startup, not automatic callback. Record before state, perform manual install, inspect available files/RAM after reset, start via installer/bootstrap if needed; use `baf acceptance` only when sufficient RAM and Supervisor running. Restore original save if needed. Do not assume manual install automatically executes reset-resume callback.
- On BN4/SF4 with verified stock state and an expendable save, test authorized `baf augmentation --install --yes` and same-node resume separately. Never bypass unknown order safety to force a test.

## Fresh / long-run / rollback
Use a separate new save or browser instance; see installer README. Record 8 GB bootstrap, earliest income, RAM transitions, progress through upgrades and 30-60 minute and offline/resume stability. Live rollback apply is deferred by owner until a suitable version exists; retain rollback journals. Test actual rollback on disposable copy, then re-update. Advanced APIs: check on each unlocked node before enabling explicit modes; verify funds, tasks, outputs and errors. Current snapshot PASS is not release acceptance.
