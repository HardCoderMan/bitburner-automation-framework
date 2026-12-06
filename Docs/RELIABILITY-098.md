# v0.9.8-dev — Reliability and Recovery I

- `baf health` is a read-only process health snapshot. It reports managed supervisor count, legacy conflicts, missing eligible services, and safety-lock state. It does not prove revenue or repair processes.
- `baf status` explicitly warns if the supervisor is stopped and does not label periodic tasks scheduled in that case.
- Manifest generation refuses missing canonical command/registry paths. Includes the corrected Analyzer/Performance/performance-analyzer.js location. Remove the obsolete repository path Analyzer/performance-analyzer.js if present; do not keep both copies.
- New updater verifies all manifest files after writes, then verifies eligible service presence when resuming an active profile. Missing services are reported as a failed health check, not a successful update. This does not automatically roll back a committed update or restart a previously stopped system.
- Income Analyzer uses live terminal progress and 30-second fallback output; report format and income logic unchanged.
- Command typo suggestions are informational only.

Installation: overlay ZIP from repository root, regenerate manifest, run tests, commit and push. Update using the existing `baf update`, then refresh updater using the explicit wget command (the existing updater does not self-update). Run `baf health`, `baf status`, `baf performance`. New updater verification is exercised on the next actual update. If intentionally stopped, use `baf start` to resume saved profile. Never launch legacy startup simultaneously.

Not included: autonomous supervisor watchdog, automatic rollback/recovery, continuous legacy conflict prevention, revenue monitoring, adaptive batch quota/idle RAM allocation. Existing batch settings remain unchanged. In-game verification pending.
