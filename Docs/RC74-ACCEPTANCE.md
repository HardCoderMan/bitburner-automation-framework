# RC.74 integrated release candidate — acceptance runbook

Target: Bitburner 3.0.2 (5b36fe2). Confirm the installed build. RC.74 freezes planned feature work and consolidates previously reviewed development for one update. It is not Stable certification. See [architecture review](RC73-CLOSURE-AUDIT.md), [closure ledger](FINAL-CLOSURE.md) and [detailed acceptance evidence](RC60-ACCEPTANCE.md).

## Release admission

Use the full immutable 40-character SHA of the merged RC.74 commit only after required PR checks and main CI succeed. Obtain the SHA from the reviewed merge record; this file cannot embed its own commit hash. Do not substitute moving main or an unmerged head. Confirm runtime, package and manifest version 1.0.0-rc.74. Tools remain separately distributed; no implicit installer/updater/rollback replacement.

## A. Existing account — no reset or new permissions

Export the game save in the game UI. Record build, BAF version, Home RAM, BitNode and active profile. Preserve state, journals and unrelated scripts. Close Dashboard, Shell, manual diagnostic jobs and boosters before applying the update. Run each command separately after the previous script finishes.

```text
home
baf version
baf health
baf status
baf performance
baf income 120
```

If RAM permits, capture the baseline completed report with `cat /BAF/income-report.txt`. Record actual time, version and reset epoch with the report. Failed or unavailable baseline is not zero income; report the reason. Do not stop income workers to make room or compare dissimilar windows as a gain.

Replace REVIEWED_SHA below with the reviewed merged RC.74 SHA. Preview only first; verify intended version and no download/checksum error. Use update rather than relying on upgrade alias in older installations.

```text
baf update --check --ref REVIEWED_SHA
```

Apply only if preview succeeds and the save is exported.

```text
baf update --ref REVIEWED_SHA
```

Do not launch a second update, blindly restart or reset after an error. Record complete output, including saved-profile resume or recovery warnings; inspect `baf status`, `baf health` and `baf rollback --list` as appropriate. Source rollback does not undo gameplay actions. No automatic new profile, config, trading, spending or reset permissions are authorized.

## B. Updated account — core smoke test

```text
baf version
baf check
baf acceptance
cat /BAF/acceptance-report.txt
cat /BAF/performance-report.txt
baf health
baf capabilities
baf income 120
```

After the income measurement reports COMPLETED:

```text
cat /BAF/income-report.txt
baf health
```

Allow comparable worker preparation before comparing baseline and post-update windows. Confirm version 1.0.0-rc.74, fresh report timestamp, unchanged reset epoch and coherent=true. Verify saved profile continuity, one managed Supervisor if previously active, no duplicate/legacy workers and no new authorization. PASS is a sampled observation. Record PENDING, WARN, LOCKED, UNKNOWN, DISABLED, ON DEMAND and WAITING RAM separately; never convert them into live functional PASS. If a diagnostic cannot fit, report actual available/required RAM and run individual read-only checks when feasible. Income reports do not embed version/epoch in this build: record these independently before and after measurement. Never substitute a previous completed report for a failed or running current report.

## C. Remaining acceptance batches

| Batch | Gates | Evidence |
|---|---|---|
| Current account | 1–4, 18, 20, 22, 26 | Core reports, profile continuity, resource contention/ownership, comparable income, Dashboard/Shell navigation and genuine errors |
| Available modules | 6–16 | Read-only capability and membership checks first; opt-in mutations only with separate authorization |
| Disposable save | 5, 19, 21, 23 | Clean 8 GB install and bootstrap, actual 8/16/32 GB RAM and handoff; controlled booster, contract, rollback and reset/recovery tests as relevant |
| Scope | 1–4, 6, 16, 17 | Remaining implementation/strategy gaps; Infiltration gameplay still manual, no unapproved waiver |
| Repository | 24, 25 | Required CI/CodeQL and manifest checks; documented evidence |

For clean install, use a separate exported/disposable save and reviewed SHA in installer URL and --ref argument. Check actual RAM using mem before running; if installer/bootstrap cannot fit, record a blocker, not a pass. Do not reset the existing account.

## D. Evidence and closure

Record exact candidate SHA, game build, test time, epoch, profile, observed result and supporting output in TEST-RESULTS.md. Use PASS, FAIL, BLOCKED or NOT RUN for each actual scenario. Code-only regression tests do not replace live evidence. No gate closes automatically. Remaining implementation gaps are not waived by successful smoke tests. Historical 7 complete / 17 partial / 2 open remains unchanged until supported evidence or an explicit owner-approved scope decision. Stable release remains blocked. After RC.74, prioritize evidence-driven fixes and genuinely necessary remaining acceptance work, not speculative features.
