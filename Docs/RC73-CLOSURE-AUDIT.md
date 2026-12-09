# RC.73 architecture and closure review

This is a pre-acceptance review for the integrated release candidate, not Stable certification. Original 26 gates and permissions are preserved. RC.74 will pin the integrated update candidate after required checks; no account reset or new spending permission follows from this review.

## Package checks

CI regenerates the manifest, checks the diff and runs Node tests. The RC.73 architecture test additionally checks exact file checksums, package-local static import targets, canonical command routes plus explicit dispatcher overrides, registered capability names, default mutation permissions and consistency of the 26-gate ledger. The Updater's import of the separately installed Installer is the one explicit packaging exception: the install instructions and dependency source must exist. The runtime update intentionally does not overwrite that tool. These checks are not a full JavaScript parser, dynamic exec-path audit, Netscript RAM measurement, end-to-end game execution or proof of all module interactions.

## Outstanding gates: evidence and implementation

| Gates | Current implementation and remaining blocker | Acceptance route |
|---|---|---|
| 1, 3 | Per-host placement, contract lease, guarded reclaim and admission exist. General manager migration and broader arbitration are not fully implemented. | Contention and restoration on disposable save; separately evaluate remaining migration scope. |
| 2, 4 | Budget guards and opt-in feedback/quotas exist; no proven optimal comparative allocation. | Comparable completed income windows and target transitions; verify spending against observed gain. |
| 6 | Bounded Darknet exploration and recovery; additional puzzle models and topology/cache behavior remain incomplete. | Explicit bounded session and recovery, only on supported game models. |
| 7, 8 | IPvGO risk heuristic and stock exposure/quote guards; strategy results not demonstrated. | Completed match counts and comparative win rate; paper stock then explicitly authorized live orders. |
| 9, 10, 16 | Faction and purchases coordinated; no automatic BitNode transition. | Available Singularity, work continuity, authorized reset/resume on disposable save, actual transition separately. |
| 11–15 | Conservative advanced manager policies implemented, not optimal strategies. | Capability and membership checks, then live staffing/profit, wanted recovery, action/skill, sleeve and charge evidence. |
| 17 | Infiltration is read-only advice; minigame/reward automation remains outside implemented scope. | Supported API or explicit owner scope decision; do not mark complete without either. |
| 18 | Bounded retry and checkpoint recovery; fault injection unverified. | Controlled interruption and restoration without replay or lost income workers. |
| 20 | Dashboard/Shell status and controls improved. | Actual navigation, help labels, genuine errors, negative values, filters and links. |
| 21 | 8 GB sequential phases and best-effort handoff fallback implemented. | Separate clean save with actual RAM, remote income and transition to exactly one managed supervisor. |

Historical complete gates 5, 19, 22–26 retain only their documented acceptance scope. Re-test relevant regressions after the integrated update; they do not certify the new build automatically.

## Acceptance sequence

1. Freeze feature work after RC.74 checks and review the exact merged SHA; export the current save.
2. Follow the [integrated acceptance checklist](RC60-ACCEPTANCE.md), replacing its historical RC.60 reference with the reviewed candidate SHA. Confirm the actual installed game build and candidate compatibility. Preview before apply; do not silently refresh independently installed tools.
3. Run current-account smoke tests and compare reports for the same version and epoch. Keep a record of locked/unavailable APIs and actual RAM shortfalls.
4. Exercise UI and enabled modules; keep advanced mutations, reset, clean-start and rollback tests on explicitly authorized/disposable saves as appropriate.
5. Record concrete evidence in TEST-RESULTS.md. Only then close supported gates or propose an explicit scope change; patch actual failures rather than starting another feature cycle.

The original account remains intact. Stable publication stays blocked by incomplete gates.
