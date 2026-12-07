# BAF 0.12.0-dev

Based on 0.11.0-dev. This is a partial development update, not a stable release or completion of the master contract.

- `baf audit`: read-only registered entry-point presence and RAM-estimate checks, writes `/BAF/release-audit.txt`; does not prove successful execution.
- Canonical command routes extracted into a shared module; command reserve includes audit.
- IPvGO heuristic evaluates captures, liberties and immediate atari; legal move mask retained. Win rate not verified in-game.
- Batch planner and target scoring skip infeasible zero-count waves. Worker assignment version bumped to force redeployment. Global budget unchanged.
- Tests cover audit normalization, capture choice and legal moves; older test checks actual move legality rather than obsolete score constant.

Remaining: full adaptive global batching, resource arbitration and ROI, complete faction/reset automation, Darknet automation, advanced locked-node managers, console lifecycle and fresh-install acceptance. No changes to those features are claimed here.

Acceptance: `baf update`, `baf version`, `baf audit`, `baf health`, `baf performance`, `baf ipvgo --cycle 100`, `baf income 600`. Compare income over equivalent windows.
