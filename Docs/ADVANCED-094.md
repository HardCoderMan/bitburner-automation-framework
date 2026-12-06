# Advanced Automation III — v0.9.4-dev

This is a partial implementation, not a stable release. The approved Master Development Checklist remains the governing scope; no outstanding item is removed.

- IPvGO: `baf ipvgo --cycle 100` opts into starting a new game only when current player is None; defaults to Netburners, size 5, bounded at 100 turns. Existing `--play` never resets a board. Strategy is basic.
- Faction: `baf faction --check`, `--join FACTION`, `--work FACTION`, `--donate FACTION AMOUNT`. Existing player work is not replaced. Donation limit: 5% of current cash per command.
- Augmentation: `baf aug-purchase --check` or `--apply 5`. Uses current price, reputation and prerequisites, prioritizes regular eligible augmentations by descending price, then NeuroFlux. 5% initial cash budget per invocation; no automatic install or Red Pill purchase. This is a greedy strategy, not a globally optimal purchase plan.
- Existing stock liquidation: `baf augmentation --status`, `--prepare`, `--cancel`. Preparation is explicitly destructive to portfolio positions; never run implicitly.
- New faction and augmentation purchase commands require Singularity. They are manual, not supervisor services. RAM reserve includes new tools but is still periodic and non-atomic.
- Progress component unchanged from verified v0.9.3. In-game tests still needed for new functionality.

Outstanding: Darknet full automation, advanced IPvGO strategy and background coordination, continuous faction/augmentation policy, Gang/Corporation/Bladeburner/Sleeve/Stanek, global batch and atomic resource/budget coordination, full UI/UX and lifecycle scope, complete Master Checklist migration, fresh BitNode testing.
