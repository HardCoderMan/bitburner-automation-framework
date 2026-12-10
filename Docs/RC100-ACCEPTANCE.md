# RC.100 — Integrated update and remaining acceptance

Target: Bitburner Steam v3.0.2 (5b36fe2); verify actual build. This is a release candidate, not Stable. The merged RC.100 SHA must be verified with required PR checks, CodeQL and main CI before applying. Do not use the unmerged branch head or moving main. The source SHA cannot be embedded in its own commit.

## 1. Current account, no new permissions

Export the save. Close Dashboard, Shell, manual analyzers and boosters; do not stop unrelated scripts or reset. Record current version, BitNode, Home RAM and current profile. Run each command separately after its predecessor exits.

```text
home
baf version
baf health
baf status
baf update --check --ref REVIEWED_SHA
```

Replace REVIEWED_SHA with the full 40-character merged SHA. Confirm the preview identifies 1.0.0-rc.100 and no download/checksum errors. Then, only if preview passes:

```text
baf update --ref REVIEWED_SHA
```

Do not blindly retry on failure. Record output and inspect health/status and rollback journal. Existing updater is used; installer/updater/rollback tools are separate from the framework payload. Source rollback cannot reverse gameplay. No automatic profile escalation is authorized.

## 2. After applying

```text
baf version
baf health
baf status
baf acceptance
cat /BAF/acceptance-report.txt
```

Check the actual version and fresh coherent epoch, saved profile continuity, one managed Supervisor, no duplicates/legacy conflict, entry points and applicable core diagnostics. The eight snapshot checks remain distinct from the extra telemetry diagnostic. A checkpoint-ready observation is not full live chart acceptance. If RAM is insufficient, report actual values and use individual diagnostics; do not kill unrelated jobs to fit them.

## 3. New or affected scenarios

| Scenario | Required evidence |
|---|---|
| Telemetry | At sufficient RAM, exactly one managed collector, fresh same-epoch checkpoint, increasing sample timestamps with Dashboard closed; reopen both chart surfaces, verify signed cash sample, 2m–6h navigation, gap handling, latest saved return and bounded rendering. No need to wait six hours before first smoke test; long-run retention remains separate. |
| Watchdog | Separate explicitly authorized fault-injection test: unexpected Supervisor exit, bounded recovery, no duplicates, stop/update isolation. Do not terminate current game services without owner authorization. |
| Resource/HWGW | Comparable completed income windows and observed RAM/process ownership; do not infer gain from utilization alone. Fault injection separately authorized. |
| Advanced modules | Read-only capability/membership first. Exercise only currently unlocked and explicitly authorized actions; record observed API results and errors. Locked modules remain pending. |
| Augmentation and BitNode | Existing manual reset evidence retained; policy-triggered reset and actual BitNode completion require separate owner approval and evidence. |
| Scope | Infiltration remains manual; unresolved global arbitration, Darknet and strategy implementation gaps remain in the closure matrix. |

Use `baf income 300` only when a comparable completed baseline exists or a new baseline is needed. Observe telemetry across normal gameplay, rather than forcing expenditures to manufacture a negative chart sample. Record the exact SHA, epoch, test time, results and outputs in TEST-RESULTS.md. Do not repeat previously accepted 8/16/32 GB clean-save, contract catalog or source rollback tests unless a relevant regression or affected change is identified. Do not interpret CI as live game evidence. Stable remains blocked until the closure criteria or explicit approved scope adjustment are satisfied.
