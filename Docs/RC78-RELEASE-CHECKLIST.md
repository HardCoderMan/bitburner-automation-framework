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
