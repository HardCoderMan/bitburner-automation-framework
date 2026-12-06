# BAF 0.11.0-dev — Consolidated maintenance package

Base: 0.10.0-dev, source archive commit 7054faa681b00428e55c7be7d9db14ee743417bf.

## Implemented (Node tests, game acceptance pending)
- Network dashboard and report: backdoor installed/missing/unknown/not applicable, no Singularity requirement.
- `baf network`, `baf income [seconds]`; command RAM reserve includes network analyzer.
- Contract solver: four additional pure algorithms, semantic logging, existing retry protection retained. In-game contract validation pending.
- Performance snapshot persisted to `/BAF/performance-report.txt`; nominal worker-count diagnostic without automatically raising the budget.
- Normalize leading slash for legacy note exclusions.
- Manifest generated from canonical paths, version 0.11.0-dev.

## Not complete / do not mark green
- Adaptive global HWGW scheduling, target sharing, process/CPU budget, atomic cash/RAM reservations, ROI/hash policies, autonomous home upgrades.
- Full adaptive booster arbitration and forced-exit recovery acceptance tests.
- Full faction/augmentation strategy and reset workflow; no automatic reset or BitNode transition.
- Darknet full automation, IPvGO strategy and win/loss telemetry; existing adapters retained.
- Full Gang, Corporation, Bladeburner, Sleeve and Stanek automation; capability-specific in-game tests.
- Unified writable console, external result capture, chart axes, safe native navigation, and remaining UI lifecycle tests.
- Fresh low-RAM installation, package-tool self-update/rollback and fault-injection tests; stable release acceptance.
- Master Development Contract must be reconciled against the complete agreed checklist; this document is not a replacement for it.

## Acceptance
Run `baf update`, `baf version`, `baf health`, `baf network`, `baf performance`, `baf income 60`, then inspect Dashboard > Network. Compare comparable 600-second income windows before any batch policy change. No automatic upgrade of advanced services or profile changes in this package.
