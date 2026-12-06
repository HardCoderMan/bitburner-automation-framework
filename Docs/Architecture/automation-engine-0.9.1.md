# Automation Engine — v0.9.1-dev

Incremental implementation of Package 1 from the agreed Master Development Checklist. This is not the final completion of Package 1 or a stable release.

## Implemented; in-game validation pending
- FULL REP/XP boost requires the managed BAF Supervisor; session records suspend Supervisor launches. Income/share managers and their workers are stopped in parent-first order. The Supervisor resumes eligible services when the session record is removed. Forced termination requires explicit booster `--restore`. Stock is not suspended; Cloud and Hacknet investments are paused during FULL sessions. Adaptive boosters skip purchased cloud hosts.
- Grow/weaken preparation is paired where RAM permits; batch assignment version bumped to 10. Existing 128-wave ceiling remains; measured throughput and global scheduling remain unverified.
- Hash mode sells hashes for money and selects affordable low-cost upgrades, one upgrade opportunity per 30 seconds; this is not ROI optimization. Existing money-node strategy is retained.
- Stock respects the configured cash reserve as a floor. Cloud investments retain the existing 85% utilization gate. These are local budget checks, not an atomic global budget allocator.
- Home upgrades: `baf home-upgrade --check` and `baf home-upgrade --check --cores`. `--apply` explicitly authorizes one purchase within 5% of available surplus, with Singularity access. No automatic periodic purchase.
- Root status reports SCHEDULED between executions. Explicit investment/live flags are respected when starting an existing profile.

## Validation
- Run `node Tools/Installer/generate-manifest.mjs` and `npm test` in the repository.
- In game: stop, update, start, status, then check home upgrades and booster checks. Full mode is opt-in; use a short REP trial before relying on it. Stop with `--stop`; after forced termination use `--restore`. Do not perform a package update or augmentation while a full session is active.
- Compare 600-second income samples under comparable conditions; inspect Cloud RAM and process counts. No performance gain is guaranteed.

## Open items (retain in Master Checklist)
Atomic multi-manager cash/RAM reservations, global batch scheduler, ROI-based hash upgrades and non-money hash policies, autonomous home upgrades, automatic low-RAM-to-supervisor transition, complete recovery and integration tests, cross-BitNode validation, complete Master Checklist repository transcription. Other packages and all their open items remain unchanged.
