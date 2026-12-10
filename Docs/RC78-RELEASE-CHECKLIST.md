# RC.78 — finite release checklist

Reviewed runtime commit: `70889ef4c5416d6af9a901594c4c266a0a4d6151`. Game 3.0.2 (5b36fe2). PR and main CI/CodeQL passed. Do not update again merely for documentation.

## 1. Existing save
- [x] Runtime update and saved-profile resume (PID 3996).
- [x] 8/8 basic acceptance; health and resource ownership PASS.
- [x] Owner accepts Dashboard appearance; no further cosmetic work.
- [ ] Record completed 300-second report, with version and reset epoch. Earlier in-progress log is not a result. Retain remaining UI-specific evidence limitations.
- [ ] Record actual Formulas acquisition/batch transition when available; not a prerequisite for publishing an explicitly limited prerelease.

## 2. Disposable clean save (do not reset existing save)

Export and retain original save, verify it can be restored, and use an isolated game profile/save on the same build. The clean test must begin with 8 GB Home and no BAF, Formulas, Singularity or paid unlocks. Do not use an existing progressed save as fresh evidence. No new spending or reset permissions. Run one command at a time in the **disposable save**:

```text
home
wget https://raw.githubusercontent.com/sonertasci/bitburner-automation-framework/70889ef4c5416d6af9a901594c4c266a0a4d6151/Tools/Installer/installer.js /Tools/Installer/installer.js
mem /Tools/Installer/installer.js
```

Initial owner evidence: clean 8 GB, 0 GB used, NUKE only, original RC.78 installer 2.55 GB, 141/141 verified and 141 missing on successful preview. No files installed yet at that checkpoint. The revised installer provides one-command setup and optional safe bootstrap start; verify the exact newly reviewed installer revision in the disposable save, including actual new RAM, successful installation, aliases and remote income. The runtime payload remains RC.78. Stop and record if measured RAM exceeds actual free capacity. If it fits:

```text
run /Tools/Installer/installer.js --setup --check --ref 70889ef4c5416d6af9a901594c4c266a0a4d6151
run /Tools/Installer/installer.js --setup --ref 70889ef4c5416d6af9a901594c4c266a0a4d6151
mem /Core/Bootstrap/bootstrap.js
run /Core/Bootstrap/bootstrap.js
```

Run the install only after check completes successfully. Run bootstrap only if it fits; direct invocation avoids dispatcher overhead. Observe rooted hosts, remote worker PIDs, rising cash, no duplicated controller, and 8 GB Home. Capture terminal output. At later 16/32 GB transitions, record actual RAM and worker continuity; manually authorize Home upgrades as needed on the disposable save. Verify one managed Supervisor after automatic handoff. Do not stop original workers or run another controller to force a pass.

## 3. Publication decision

The original 26-gate contract remains unchanged. Stable v1.0.0 is blocked by remaining implementation and acceptance criteria, including general arbitration, live advanced APIs, reset/recovery and unsupported Infiltration gameplay. Owner may explicitly approve a limited initial public prerelease (RC.78) after clean-install evidence, with known limitations and experimental/locked modules clearly identified. This does not close the original gates. No release published by this documentation change. For Stable, obtain remaining evidence or an explicit revised contract. Pin the exact tested runtime SHA in install and update instructions; preserve branch protection and existing permissions. 

### Clean setup progress

Initial installer apply passed on 8 GB: 4.75 GB installer, 141 files verified/added, both aliases ready, bootstrap active. The new standalone installer presentation needs visual and actual RAM verification; no runtime change. Next capture ps, free, remote worker inventory and income; then verify 16/32 GB handoff. Do not restart the clean save solely because the initial installation was successful.

### Actual 8 GB -> 32 GB checkpoint

Owner evidence, 2026-12-09, Steam 3.0.2 (5b36fe2), RC.78 disposable fresh save: 8.00/8.00 GB used, one Bootstrap PID 157, seven zero-port hosts rooted; owner reported nearly $30m before manual upgrades. At 32 GB, 16.20 GB used / 15.80 GB free, Supervisor PID 293 --managed and Scheduler PID 294, Bootstrap absent. Health 22:36:56: one managed Supervisor, zero legacy processes, no conflict, EARNING, faction advice/contracts/batch/share WAITING RAM. Three concurrent CLI invocations caused RAM admission refusal for status/income; sequential income succeeded. Completed report ID 1796845187659-353, 22:39:47–22:41:47 local, hacking and net cash +$1.961m, $1.511m -> $3.472m, extrapolated $58.841m/h, all other source counters zero, TIX unavailable, Cloud sampled zero (not proof of absent actual income). No controlled comparison or uninterrupted per-host PID trace. Separate 16 GB Home snapshot, ownership-safe stop/recovery, low-RAM read-only diagnostics and latest standalone installer visual/RAM verification pending. Gate 21 advances Open -> Partial; no full gate closed. Ledger 7 complete / 18 partial / 1 open. No new runtime or permission changes.

- [x] Actual 8 GB install and bootstrap startup (installer revision 6074d876bc81028723208ab926148f116eb7ac41).
- [x] Seven initial rooted hosts and positive owner-reported balance before upgrades.
- [x] Automatic managed handoff observed at 32 GB and positive 120-second income.
- [ ] Separate 16 GB Home snapshot, worker ownership/stop/recovery and remaining low-RAM diagnostics.
- [ ] Branded installer from merged 015b9587a15da73fdcc944ef831d6de922114073: measure RAM, inspect read-only setup preview rendering; actual clean apply of that presentation revision still pending.

### RC.79 clean-save continuation

Owner-provided RC.79 live BN1 (Bitburner 3.0.2, 5b36fe2) acceptance on 2026-12-10 local time 00:21:05: 7 PASS, 0 FAIL, 0 WARN, 1 PENDING (share, verified RAM deferral from module readiness); 51/51 entry points, valid config and active profile, one managed Supervisor, no legacy/duplicates, 1 committed journal, 25/6400 cloud processes, 23.35 GB free / 64 GB Home, Supervisor 9 GB, contracts 30/30 registered. Doctor at 00:21:13: required files present, 24 GB free / 64 GB. Static Bootstrap 8 GB; estimated control minimum 27.1 GB. These are snapshots, not full startup or unlocked API certification. Earlier actual RC.78 clean install and 32 GB handoff remain separately recorded.

Completed 300-second income report ID 1796851290806-986, 00:21:30–00:26:30 local (2026-12-09T21:26:30.808Z): hacking $29.896m ($358.746m/h), Hacknet gross $4.642m ($55.703m/h), Hacknet expenses -$9.928m, cash $161.967m -> $158.416m, all-source net -$3.550m. Four observed 128->256 GB Cloud upgrades (workers 7–10, $7.04m each) total $28.160m, reconciling the rounded gross-income/expense/cash figures. Combined gross extrapolation $414.449m/h; Hacknet net -$5.286m over the window. Cloud sampled $15.572m ($186.857m/h), 52.09% of global hacking, all sampled starter; 12/25 hosts positive sampled direct hack, 13 zero (not proof of no income; sampling and prep phases matter), 90–100% worker presence. TIX unavailable. Compared with RC.78 32 GB clean baseline $58.841m/h, hacking extrapolation ~6.10x; different player and fleet progression, no controlled algorithm/ROI attribution.

Refreshed updater preview at 00:16:21 against reviewed tool fix 8a57ed5ace0dbe3c6fcdb64b8c0d538fb37495a9: Already up to date RC.79 (42.7s); no source change, live core continued. Actual corrected apply/resume remains pending. No new permissions, runtime change, or gate closure. Gate 20 remaining specific UI checks; Gate 21 separate 16 GB and low-RAM ownership-safe stop/recovery/diagnostics and current branded installer validation. Original progressed-save 300s report is a separate outstanding item, not substituted by this BN1 window.

### RC.79 128 GB lifecycle continuation

RC.79 BN1 128 GB owner evidence, 2026-12-10 local: at 00:32:06 acceptance 8 PASS / 0 FAIL / 0 WARN / 0 PENDING; 51/51 entry points, 30/30 registered contract types, one managed Supervisor, zero legacy/duplicates/missing, 58.40 GB free, share RUNNING, one committed journal, 25/6400 Cloud processes. Stop preview at 00:35:04 reported 62 BAF processes and no changes. Actual stop at 00:35:56 succeeded; status at 00:36:09 showed zero BAF and legacy processes, Supervisor stopped, Cloud/Hacknet still enabled in saved profile. Restart without new flags at 00:36:22; PID 1078 active at 00:36:27, share initially deferred. At 00:36:48 acceptance again 8/8 with no missing/duplicate/legacy processes, share RUNNING and 74.40 GB free / 128 GB. At 00:36:52 actual neo-net Compression I: RLE Compression solved, 92 reputation each for NiteSec, Sector-12 and Netburners. Ordinary stop/restart, saved-profile continuity, automatic share admission and actual contract reward passed at 128 GB. No unrelated test process was present, so this is not proof of preservation of unrelated scripts. No injected fault/reset or corrected updater apply tested. Gate 18 remains partial; Gate 21 low-RAM 8/16/32 stop/recovery, separate 16 GB observation and diagnostics still require a separate disposable save. No gate count changes.

Next: finish current-save UI interactions before a separate disposable low-RAM run. Export the current save and retain the original backup before any destructive game reset. Do not reset solely for repeated 128 GB snapshots. No new runtime change is required by this checkpoint.

### RC.79 clean branded setup and early lifecycle

RC.79 clean disposable save, game 3.0.2: branded setup preview measured 4.75 GB and verified 143/143 in 43.3s; clean single-line install verified and added 143/143 in 41.8s, both aliases and bootstrap startup observed. At 8 GB one Bootstrap used all RAM and seven hosts rooted. n00dles worker PID 9 with exact bootstrap args; controller PID 23 killed, stop-workers completed, 8 GB free and n00dles empty. Bootstrap PID 25 restarted and n00dles worker PID 32 observed. At 16 GB: 8 GB used/8 GB free, one Bootstrap PID 36, baf health executable but misleadingly reports missing managed Supervisor and inspection required. This is a diagnostics defect, not proof of failed bootstrap. RC.80 candidate corrects terminal health/status to recognize valid early controller/phase and remote workers, distinguishes missing/starting/paused/conflict, does not claim throughput. No purchase/profile/worker logic change. Two regression tests. New actual RAM and diagnostics retest required; 16/32 stop/recovery, unrelated-script preservation and 8 GB read-only diagnostics remain pending. Gate 21 stays partial, 8 complete / 17 partial / 1 open.

### RC.81 low-RAM stop admission

RC.79 16 GB disposable BN1: test-keep.js PID 47 (1.60 GB), Bootstrap PID 46 (8 GB), 6.40 GB free. baf stop dispatcher PID 48 correctly refused 7 GB system tool (0.60 GB shortfall); both unrelated and Bootstrap/remote worker PID 32 survived. RC.81 routes stop/preview on <=16 GB Home to guarded Bootstrap helper, validates controller and tagged worker identity, stops producer first, re-inventories, refuses locks/managed or foreign automation; exact read-only stop preview/system status no longer conflict with Bootstrap. Four regression tests. Normal stop above 16 GB unchanged. Actual helper and dispatcher RAM, preview/stop preservation, RC.80 early diagnostics and 32 GB lifecycle pending. Fully occupied 8 GB still requires native exact PID kill followed by helper. No purchase/profile changes. Gate 21 partial; 8 complete / 17 partial / 1 open.

### RC.81 actual 16/32 GB acceptance

RC.81 live disposable BN1 / game 3.0.2, 2026-12-10. Stopped RC.79 controller PID 58 using native kill; helper stopped remote workers, unrelated test-keep.js PID 47 retained. Immutable RC.81 ref a891a7e95e27cc83104e2ed34ae5f1feadbe531b check 6 changed/0 added (45.1s), apply 6/0 committed, journal /BAF/update-journal-1796898338757-64.txt. 16 GB at 13:26:07 health ACTIVE PID 74, 7 remote/7 total; stop preview 1 controller/7 workers/no changes; normal baf stop succeeded, 1.60 GB used/14.40 GB free, PID 47 unchanged, n00dles empty. baf start at 13:28:30 used early fallback; health ACTIVE PID 91/7 workers. Upgrade to 32 GB with PID 47 retained: transient handoff PID 94 and Supervisor PID 95, 25.60 GB used, then bootstrap exited; first health showed hacking and optional services waiting RAM, not full health. baf stop at 13:29:42 succeeded, 1.60 GB used/30.40 GB free, only PID 47. baf restart restored profile, Supervisor PID 112; health 13:30:11 one supervisor, no legacy conflict, capacity limited with optional modules waiting; hacking no longer waiting, retry history two attempts. Income report 1796898709367-129: 13:31:49–13:33:49, 120.00s, global hacking +$24.962k ($748.846k/h extrapolated), cash $285.664k -> $310.626k; no other source contribution. Actual 16/32 GB lifecycle and unrelated process preservation accepted by observed evidence. Fully occupied 8 GB native process/RAM/network observations and exact PID stop/restart previously passed; separate BAF-generated read-only diagnostics while 8 GB Bootstrap remains active still pending, use native worker log inspection without launching a Home script. No claim of full optional service health, automatic updater resume in managed mode or negative income test. Gate 21 remains partial pending final 8 GB diagnostic; ledger 8 complete / 17 partial / 1 open.

### RC.81 final gate 21 acceptance

Gate 21 CLOSED — cumulative RC.79–81 real-game acceptance, 2026-12-10, Steam 3.0.2 (5b36fe2). Final independent fresh RC.81 save: installer PID 1, immutable runtime ref a891a7e95e27cc83104e2ed34ae5f1feadbe531b, 143/143 verified and added, both aliases ready, 42.3s, no automatic spending, Home 8/8 GB, one Bootstrap PID 11, n00dles exact tagged worker PID 9. Native tail on PID 9 returned BAF-generated diagnostic: STARTER | n00dles | GROW | money 4.00% | security 1.00/1.00. This verifies an active read-only worker diagnostic without extra Home RAM and correct preparation action under the existing 20% money floor; it is not a measured hack payout or an independent full health command at 8 GB. At fully occupied 8 GB native inspection and exact-PID stop followed by guarded helper remain necessary. Combined with earlier 8 GB stop/restart and remote worker recreation, RC.81 16 GB health/preview/stop/start and 32 GB automatic handoff, preservation of unrelated PID 47, restart, capacity-aware health and positive 120s income, the original low-RAM lifecycle gate is satisfied. No new permissions or runtime changes. Gate 18 fault/reset recovery and advanced module gates remain partial. Current ledger 9 complete / 16 partial / 1 open (26 total).

### RC.81 real 128 GB fault recovery

RC.81 live 128 GB BN1 recovery checkpoint, 2026-12-10 local, game 3.0.2. RC.79 -> RC.81 immutable ref a891a7e95e27cc83104e2ed34ae5f1feadbe531b: check 6 changed/0 added, apply committed journal /BAF/update-journal-1796899792665-93.txt, saved-profile Supervisor PID 94 resumed and eligible services verified. 13:50:03 acceptance 8/8, 66.40 GB free. Fault 1: killed Scheduler PID 95, 13:52:13 health missing hacking but EARNING, 13:52:47 new PID 184 with Supervisor 94, batch 96, share manager 97 and worker 98 unchanged, healthy/EARNING. Fault 2: killed n00dles worker PID 144 (joesguns, tag 7); replacement PID 202 (sigma-cosmetics, tag 7) observed without manual restart; 13:55:48 healthy/EARNING; following home ps confirmed Supervisor 94 and Scheduler 184 unchanged. Fault 3: killed Supervisor 94; Batch emitted unverified ownership/no fleet mutation warning, health reported 0 supervisors and stale/unavailable telemetry at 13:57:59. Explicit baf restart at 13:58:16 restored saved profile, Supervisor 220, Scheduler 221, Batch 226; share initially WAITING_RAM (7 PASS/1 PENDING at 13:58:30). Contract solver at 13:58:31 gained $25m on zb-institute Algorithmic Stock Trader I. At 14:01:26 Share 301 and worker 302 admitted, acceptance 8 PASS/0 FAIL/0 WARN/0 PENDING, 70.40 GB free, one Supervisor, no duplicates/legacy, two committed journals. Ordinary automatic service/worker recovery, fail-closed batch mutation on supervisor loss, explicit supervisor recovery, and managed updater resume verified. No independent watchdog exists, no claim of autonomous supervisor resurrection. Current BN1 Singularity locked and reset tool measured 175.20 GB, so authorized augmentation reset/callback is not executable in this 128 GB save; test on disposable Singularity-enabled save with measured sufficient RAM and queued augmentations. Gate 18 remains partial; 9 complete / 16 partial / 1 open. No runtime or permission changes.
