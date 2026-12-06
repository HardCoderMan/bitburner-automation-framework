# BAF 0.9.9-dev — Recovery and monitoring

- Managed supervisor checks for legacy processes on rooted network and cloud hosts each tick. It pauses new launches during conflict and resumes when cleared. Existing processes are not killed automatically.
- Failed or short-lived service launches receive exponential retry backoff (15 seconds to 5 minutes); stable running services clear retry state. This does not recover a dead supervisor itself.
- Warns once when the global hacking income counter remains unchanged for 10 minutes while hacking is enabled and safety locks are absent. This is a diagnostic, not a proof of failure; no automatic destructive restart.
- Income analyzer prints timing information before its live progress row.
- Existing batch budget, target assignment and booster policies are unchanged. Adaptive capacity and cross-manager resource optimization remain open.

## Install
Merge this ZIP into repository root, commit and push all files including manifest.json. Run `baf update`, then `baf version`, `baf health`, `baf status`. If the supervisor is stopped, use `baf start --invest --live-stock` only if that is the desired profile. No legacy startup.js. Existing profile is retained by updater.

## Validation
Node unit tests for recovery and 0.9.8 reliability pass; real game runtime is not tested here. Baseline source files were reconstructed by matching checksums from the 0.9.8 release manifest. Public GitHub connection failed in build environment.
