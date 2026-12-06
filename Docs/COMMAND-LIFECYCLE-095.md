# BAF 0.9.5-dev — Command and lifecycle changes

Status: implemented and locally tested; Bitburner runtime verification pending.

## Commands

- `baf start`, `baf stop`, `baf restart`: execute by default. `--check` / `--dry-run` preview only; old `--apply` accepted.
- `baf update`: applies verified framework changes; if a managed Supervisor was running, stop producers then workers, apply journaled changes, resume saved profile. No restart on unchanged update. Close Shell/Dashboard and manual tools first. Active boosters, safety locks, legacy processes and incomplete profiles block mutation.
- `baf update --check` or `--dry-run`: preview only. `--ref` still supported.
- `baf rollback`: confirmation required; stop BAF first. `--yes` bypasses prompt; `--list` and `--check` read only.
- `baf restore`: confirmation required; `--yes` bypasses prompt.
- `baf ipvgo --cycle 100`: existing board behavior, single live progress row and moves/passes/new-games totals. These are not win/loss statistics.

## One-time migration from 0.9.4-dev

Stop BAF, run the old updater with `--apply`, then fetch the new updater and rollback tools from the repository. Start with the previously used flags. Subsequent `baf update` commands manage service lifecycle. Tool files are still not automatically updated or included in the core update journal. A failed update after stopping the system intentionally leaves it stopped for inspection. Do not force restart if a pending update journal remains.

## Open contract items

Full resource coordination, batch throughput verification, advanced game modules, UI/UX, automatic tool self-update, complete Master Checklist export, clean BitNode and low RAM tests remain open. No automated reset or BitNode transition is introduced.
