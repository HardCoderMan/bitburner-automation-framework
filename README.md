# Bitburner Automation Framework (BAF)

**BAF by Soner Taşcı — v1.0.0-rc.150 (release candidate)**

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE) · [Star / Watch / Fork on GitHub](https://github.com/sonertasci/bitburner-automation-framework) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

Independent community software for Bitburner. Clean 8 GB installation and 16/32 GB bootstrap lifecycle, actual source rollback and the 30-type contract catalog have recorded live acceptance. RC.132 passed the current-account 8/8 basic acceptance. Public MVP publication is on hold at owner request; scope remains frozen. see [MVP release scope and known limitations](Docs/MVP-RELEASE.md). Full contract and Stable certification are not complete. See the [closure matrix](Docs/FINAL-CLOSURE.md) and [historical release notes](Docs/README-RELEASE-HISTORY.md).

Modular automation for Bitburner 3.x. Target game build: 3.0.2 (5b36fe2). Node tests are not in-game tests. Review [PROJECT-CONTRACT.md](PROJECT-CONTRACT.md), [ROADMAP.md](ROADMAP.md), [TEST-PLAN.md](TEST-PLAN.md), [TEST-RESULTS.md](TEST-RESULTS.md) and [CHANGELOG.md](CHANGELOG.md) before deploying.

[![CI](https://github.com/sonertasci/bitburner-automation-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/sonertasci/bitburner-automation-framework/actions/workflows/ci.yml)

BAF is a JavaScript/Netscript automation framework for the Bitburner programming game. It includes adaptive HWGW batching, cloud server management, coding contract solvers, stock and Hacknet management, a dashboard and a terminal console. Advanced modules are gated by game capabilities and opt-in policies. Not affiliated with the Bitburner developers.

[Installation](Tools/Installer/README.md) · [Releases](https://github.com/sonertasci/bitburner-automation-framework/releases) · [Issues](https://github.com/sonertasci/bitburner-automation-framework/issues) · [Release and discovery guide](Docs/PUBLISHING.md)

## Why I built BAF (Neden Yaptım?)

I built BAF to turn Bitburner's collection of independent automation scripts into a cohesive, resource-aware automation system. A fresh save has very limited Home RAM, while later progression introduces competing hacking targets, investment decisions, privileged APIs and exclusive player actions. Individually useful scripts can fight for RAM or cash, interrupt manual work, or leave the game in an inconsistent state after an update or reset.

The goal is to start from a clean save, earn income with minimal resources, transition to supervised automation when capacity permits, and grow toward advanced gameplay without requiring constant manual orchestration. The challenge is not simply writing more scripts; it is coordinating their lifecycle, ownership, resource budgets, authorization and recovery inside the game's constraints.

This is also a software architecture exercise: a modular control plane, capability-aware scheduling, distributed execution, guarded state transitions, observable behavior and reproducible release engineering. BAF runs inside Bitburner using Netscript/JavaScript, not on an external server or real-world network.

## Architecture

The diagram shows the current logical architecture, not a claim that every module is fully automated or that every resource is globally atomic. Home owns control and persistent framework state; remote game hosts primarily execute workers, with a bounded Contract Broker placement path as an explicit exception.

```mermaid
flowchart TD
    Player["Player / Bitburner terminal"] --> UI["Dashboard · Shell · baf commands"]
    Player --> Tools["Installer · Updater · Rollback"]
    Tools --> Manifest["Reviewed SHA · manifest · source journal"]
    UI --> Lifecycle["System lifecycle"]
    Lifecycle --> Bootstrap["Low-RAM Bootstrap"]
    Lifecycle --> Supervisor["Home Supervisor"]
    Bootstrap -->|RAM-checked handoff| Supervisor
    Watchdog["Independent Watchdog"] -->|bounded recovery| Supervisor
    Policy["Config · saved profile · capability gates"] --> Supervisor
    Supervisor --> Registry["Registry · scheduling · admission"]
    Registry --> Managers["Home managers: root · hacking · economy · progression"]
    Registry --> Advanced["Opt-in / capability-gated modules"]
    Managers --> Resource["RAM / cash / target policies"]
    Advanced --> Resource
    Resource --> Workers["Rooted network / Cloud workers"]
    Bootstrap --> Workers
    Managers --> Broker["Contract Broker"]
    Broker -->|bounded job| Workers
    Managers --> Game["Bitburner Netscript APIs"]
    Advanced --> Game
    Workers --> Game
    Managers --> State["Home reset-scoped state · logs"]
    Supervisor --> State
    Game --> Diagnostics["Analyzers · health · acceptance"]
    State --> Diagnostics
    Diagnostics --> UI
```

- **Control plane:** [Core/Bootstrap](Core/Bootstrap), [Core/Supervisor](Core/Supervisor) and [Core/Registry](Core/Registry) manage startup, admission, scheduling and bounded recovery.
- **Domain and execution:** [Manager](Manager), [Worker](Worker) and [Booster](Booster) separate policy and planning from game actions; ordinary income workers are distributed across rooted and purchased hosts.
- **Cross-cutting contracts:** [Core/Resources](Core/Resources), [Core/State](Core/State), [Core/Config](Core/Config) and [Core/Capabilities](Core/Capabilities) provide cooperative resource guards, scoped state and authorization checks.
- **Operations and delivery:** [Analyzer](Analyzer), [Core/UI](Core/UI), [Core/Diagnostics](Core/Diagnostics), [Tools](Tools) and [Tests](Tests) provide observability, staged installation, source rollback and verification.

## Technical trade-offs

| Decision | Why this approach | Cost / known limitation |
|---|---|---|
| Small isolated bootstrap phases, then supervised handoff | Netscript API RAM costs make a monolithic controller unsuitable for a fresh 8 GB Home. | More lifecycle states and RAM-dependent behavior; native diagnostics may be needed at 8 GB. |
| Home control plane with distributed workers | Preserves a consistent configuration/state owner while using remote RAM for income. | Home can remain a bottleneck; general remote manager migration is not complete. |
| Cooperative ownership checks, reservations and optional shared spending | Avoids a large mandatory coordination service and respects manual processes. | Not a global atomic transaction system; unrelated scripts may bypass these guards. |
| Capability gates and explicit permission for spending, work and resets | Locked APIs and irreversible actions must not be silently assumed or authorized. | Some modules remain advisory or wait for capabilities and owner approval. |
| Bounded HWGW waves and modeled ROI | Balances timing, RAM, process count and estimated income without repeatedly interrupting active workers. | Model estimates are not measured profit; comparative live performance is still required. |
| Reset-scoped state, exact process identity and bounded recovery | Rejects stale or ambiguous state and reduces accidental interference during recovery. | Recovery may defer on uncertainty; process protocol matching is not authentication. |
| Reviewed immutable source, staged checks and source rollback | Makes deployment reproducible and recoverable from package failures. | Rollback restores framework source, not purchases, resets or other game actions. |
| Dependency-free Node tests plus separate game acceptance | Fast deterministic feedback without claiming mocks reproduce the game runtime. | RAM charges, unlocked APIs, timing and profitability require real in-game evidence. |

Current scope and limitations are tracked in the [closure matrix](Docs/FINAL-CLOSURE.md). Infiltration advisor is accepted and complete within owner-approved read-only scope; gameplay remains manual because the supported API does not expose automated execution. No Stable certification is implied by CI alone.

Managed Hacknet ROI defaults to 24 hours; `resources.hacknetRoiHours` accepts an explicit 1–720 hour setting in the existing config. No automatic increase or new spending permission. Both ordinary managed money-node managers honor the configured horizon; optional global ROI arbitration retains its separate 24h gate. Faction `--check` reports actual current work, tracked identity and switching policy.

Optional `automation.preferredAugmentations` is an ordered semicolon-separated list of exact augmentation names (up to 20); reachable prerequisites inherit priority. Both REP planning and purchase ranking respect it without bypassing affordability or existing work/purchase permissions. Empty list retains prior behavior; The Red Pill REP priority remains first.

## Developer checks

Node.js 22 or newer; no dependencies needed.

```sh
npm run manifest
npm test
```

## Existing installation (RC.74 acceptance)

For this integrated candidate, follow the [RC.74 acceptance runbook](Docs/RC74-ACCEPTANCE.md), including a save export, baseline reports, exact reviewed commit SHA, successful preview and post-update reports. Close BAF Dashboard, Shell and manual jobs/boosters. Do not delete state or journals or apply from mutable main.

The updater stages and checks the source manifest, journals changes, and attempts to resume the saved managed profile. If update/resume fails, stop and inspect output; do not blindly restart or reset. Use `baf rollback --list`, `baf rollback --check`, then `baf rollback` (confirmation required) when appropriate. Rollback covers framework source changes, not game actions. The old updater can fetch this candidate by commit SHA; it cannot parse beta tags. Installer/updater/rollback tooling is distributed separately from the framework payload; do not assume `baf update` refreshes the tools themselves. See the manifest `tools` section. Only refresh tools from the same reviewed commit after core smoke tests.

## RC.74 integrated update and acceptance

Follow the [RC.74 acceptance runbook](Docs/RC74-ACCEPTANCE.md) before any update. Use the exact reviewed merged SHA after required checks, export the save, preview first, then preserve the active profile and run diagnostics sequentially. RC.74 is a historical integrated acceptance checkpoint; later candidates address remaining implementation gaps before a consolidated game update. The earlier RC.60 checklist is retained for detailed historical evidence requirements. No snapshot closes untested live gates.

## Live acceptance

RC.15 dummy-contract run: 29/30 accepted, one Hamming decoder failure before submission. RC.16 corrects the decoder's padded-block and numeric-domain assumptions; RC.16 live retest accepted all 30 types; the catalog acceptance gate is closed. Actual source rollback from RC.16 to RC.15 and reapply with saved-profile restart also passed. This is not exhaustive correctness or Stable certification.

See [test results](TEST-RESULTS.md) for recorded evidence and [live test tools](Tests/Live/README.md) for the separate dummy-contract acceptance harness. The harness requires a disposable save, explicit confirmation and stopped BAF services. It is not distributed by the runtime updater. A successful snapshot or income window does not certify the complete contract.

## Fresh install

## Quick install (one terminal line)

For a new game, copy the following complete line into the Bitburner terminal. Replace both REVIEWED_REF values with the same reviewed immutable SHA or published release tag. Do not use an unreviewed moving branch. This downloads the canonical installer, verifies and installs the manifest and tools, registers aliases without replacing existing aliases, then explicitly requests a fresh idle-Home bootstrap.

```text
home; wget https://raw.githubusercontent.com/sonertasci/bitburner-automation-framework/REVIEWED_REF/Tools/Installer/installer.js /Tools/Installer/installer.js; run /Tools/Installer/installer.js --setup --start --ref REVIEWED_REF
```

A standalone colored ASCII setup panel displays live verification and installation progress, file counts, elapsed time and results; a bounded ANSI text fallback is used if terminal rendering is unavailable. `--check` remains an optional read-only preview; "to install" is not an error. Omit `--start` for install only. The bootstrap does not authorize automatic spending; installation and startup require adequate RAM. On an existing installation use `baf update`; auto-start is refused if any manifest file was already installed or Home is busy. A completed install is not rolled back for a startup failure. Verify the terminal reports `BAF bootstrap active` before treating startup as successful. If auto-start is skipped, inspect the reason and use `run /Core/Bootstrap/bootstrap.js` when safe. A fresh game has no BAF alias until installation.

After publication, download installer from the reviewed commit rather than a moving branch. See [Tools/Installer/README.md](Tools/Installer/README.md). On a low-RAM Home, try `baf start --invest --advanced` (RC.47 measured fallback) or `run /Core/Bootstrap/bootstrap.js --invest --advanced` directly if the dispatcher cannot fit. Bootstrap keeps remote income workers during its managed handoff. Do not start a second controller. Clean 8 GB install and separate 16/32 GB low-RAM lifecycle acceptance passed in BN1 through RC.81, including final installer visual/RAM and native worker diagnostics. At fully occupied 8 GB, use native ps/tail and the documented exact-PID stop fallback.

## Progression controls

`baf start` preserves the stored profile. Spending and live trading remain opt-in (`--invest`, `--live-stock`); `--advanced` enables scheduled programs/backdoors. New `--progression` enables the bounded periodic gang recruitment, Bladeburner recovery, sleeve recovery, Stanek charge and faction join/work tasks, subject to capabilities and RAM. Do not enable these on the initial smoke test. If BAF is already running, `baf stop` then `baf start --progression` explicitly enables this group while preserving other saved flags. This may change in-game membership, work and tasks; use only when desired. Automatic augmentation reset is separately opt-in in beta.5; no automatic BitNode reset is included.

Read-only commands: `baf progression`, `baf infiltration`, `baf darknet --check`, `baf audit`, `baf capabilities`, `baf doctor`. Darknet cache collection and bounded exploration are explicit; see [historical release guidance](Docs/README-RELEASE-HISTORY.md#beta6--darknet-ipvgo-and-capability-diagnostics).

## Scope

`Core/`, `Manager/`, `Booster/`, `Worker/`, `Analyzer/`, `Tools/`, `Tests/`, `Docs/` retain their existing casing and canonical paths. BAF is licensed under the [MIT License](LICENSE), copyright Soner Taşcı. Third-party rights and game assets are not granted by this license.

## Current status (RC.150 candidate)

RC.150 adds Bitburner-specific Pr0verFl0 text puzzle, explicit synthetic OpenWebAccessPoint login clue, larger numeric NIL position puzzle, bounded Labyrinth DFS with verified moves/backtracking (128 moves or existing deadline), and fractional MathML grammar support without executing clue text. Labyrinth has additional labreport RAM; no broader exploration depth or automatic profile authorization. All ordinary generator model families now have at least a bounded solver or existing game-note route; full difficulty coverage is NOT claimed. Labyrinth requires actual reachability and sufficient time/charisma/RAM; larger unsupported candidate domains and missing/ambiguous feedback still defer. TopPass is note-driven. No external network or credential handling. Live acceptance remains pending, as does owner decision on whether bounded coverage satisfies the reconstructed contract.

RC.149 adds a bounded finite-domain game puzzle engine for ambiguous Laika4/EuroZone country clues, PHP 5.4 permutations and RMS feedback, and small numeric DeepGreen, NIL, RateMyPix.Auth, Factori-Os, BigMo%od, 2G_cellular and one-digit KingOfTheHill. Max 900 candidates, 16 sampled probe candidates plus bounded arithmetic probes, ten attempts, one interactive target per explorer pass, cancellation and unambiguous in-game feedback required. Larger domains, unsupported Pr0verFl0/OpenWebAccessPoint and special Labyrinth gameplay remain deferred; TopPass remains note-driven. No general password search or external network use. Not a complete model guarantee or a live result. No additional API imports beyond RC.148; no deployment or gate closure.

RC.148 adds bounded interactive numeric gameplay for AccountsManager_4.2 and BellaCuore range puzzles using v3.0.2 in-game directional feedback; at most one interactive target and ten guesses per explorer pass, with exact model/metadata rechecks, cancellation, and ambiguity deferral. Unique EuroZone country clues and near-integer fractional-base OctantVoxel clues supported. Source: game v3.0.2 ServerGenerator.ts, authentication.ts and NetscriptFunctions/Darknet.ts. This adds the in-game feedback API to explorer RAM cost; existing RAM admission remains and actual RAM must be verified. Other unsupported interactive models remain open, no scope waiver or gate closure.

**Delivery queue: 12 accepted / 13 acceptance-ready candidates / 1 known functional gap (Darknet, gate 6).** Acceptance-ready means the existing implementation is available to exercise the remaining documented criterion, not that every original requirement has been independently audited or passed. The original 12 complete / 14 partial gate ledger is unchanged. Freeze speculative feature/diagnostic churn; remaining review and any fixes must address a specific failed criterion or a concrete unmet requirement.

[Consolidated delivery queue](Docs/REMAINING-ACCEPTANCE.md#consolidated-delivery-queue--rc147).

RC.147 stops paper simulation before a new tick if its checkpoint was externally changed. Augmentation resume refuses conflicting active profiles, revalidates exclusive automation ownership and exact intent/profile after awaited writes and before spawning, including package/bootstrap conflicts. Callback remains one-shot: if final checks fail after consuming intent, inspect and start manually; no automatic replay. Entry-point tests exercise paper resume/conflict, exact callback launch, conflicting profile, concurrent maintenance, and read-only progression with changing epoch. No new reset, transition or live trade permission. Live outcomes remain pending.

RC.146 centralizes existing maintenance mutation admission in the shared advanced entry guard, before touching feature APIs; read-only checks retain the existing maintenance policy. Real full/narrow entrypoint regression matrix covers nine entrypoints across locked/unknown capability, maintenance, augmentation lock, competing manager and read-only maintenance preview (54 scenarios). No new action permissions or automatic profile changes. Unlocked live outcomes and comparative strategies remain pending; tests are simulated Netscript observations, not live evidence.

Development and live acceptance are tracked separately in [remaining acceptance](Docs/REMAINING-ACCEPTANCE.md#consolidated-delivery-queue--rc147).

RC.145 adds read-only per-sample income-window evidence: canonical Cloud host/RAM/managed allocation signatures (excluding transient batch children), hacking level and reset epoch; distinguishes unavailable, changed reset, changed fleet, changed skill and sampled stable. Reports start/end signatures and change counts alongside actual income/expense counters. Unknown/mixed ownership is not certified. No automatic comparison claim, policy change, new purchase, or mutation; equal sampled signatures alone cannot prove attributable ROI or control unobserved events. Live matched windows remain pending.

RC.144 adds a reset-scoped shared bank of exact host-named Bitburner-generated game notes only, up to 64 entries, 30-minute expiry, deduplicated and merged through existing verified sequential graph exchange, including leaf discoveries. Valid legacy graph seeds/results remain readable. Conflicting shared clues defer; local adjacent/dictionary clues remain local. Completed bounded passes persist the bank on Home; diagnostics report counts only. Game-only clue values may be present in local state and transient worker arguments/result files; never external credentials or raw values in terminal logging. No additional attempts, depth, cache actions or authorization changes. Live shared-note transfer and use, interrupted restart and unsupported interactive models still pending.

### Earlier live follow-up

#### RC.141 live follow-up — 2026-12-11 14:37–15:20

RC.141 live 14:37:29 ownership FAIL: cloud-worker-21 PID 353 unverified batch child; 25 hosts, 15 batch parents, 2 starters, 8 idle hosts, 56.22% RAM, 42,143 GB free, 223 observed/4449 planned processes. Global fleet mutation correctly deferred in 18 warnings from 14:37:41 through 14:46:11; no further warning in supplied log after worker-21 upgrade to 4096 GB. Exact child args/parent identity unavailable; cause not established. Subsequent 15:24 audit confirmed recovery. Do not kill/adopt an unverifiable worker or infer successful recovery. Follow-up audit and income report obtained; prior 300s window overlapped the ownership block and two Cloud upgrades, so not a controlled comparative benchmark.

RC.141 live 15:19:12 automatic rothman-uni backdoor success and explicit Terminal restored and verified: home; closes previously unobserved restoration trace within already accepted gate 9. 14:46:26 second automatic augmentation purchase verified, Hacknet Node Cache Architecture Neural-Upload from Netburners, $71.677m. 15:08:47 Darknet cache awarded CTK x11 and karma loss -3; Pr0verFl0, PHP 5.4 and AccountsManager_4.2 remained unsupported/deferred. No new gate closure.

Gate counts remain 12 complete / 14 partial. No runtime changes.

RC.142 owner live 2026-12-11 15:53–15:54: installed 3 files and resumed saved-profile Supervisor PID 24304; explicit depth-2 watch completed 3/3 passes at 15:54:09, :29 and :48, each reporting 4 observed hosts including home; 6 distinct observed hosts across the three passes. Read-only check between passes showed active checkpoint, ready, complete graph, rotation 78, 1 launched Home visit; no authentication or cache action by check. Successful graph exchange and repeated bounded rotation verified; not evidence of cross-branch collision prevention, interrupted restart or note-derived access. RC.143 distinguishes valid read-only check/hints invocations from exploration owners, preserving conflict handling for all mutating and malformed invocations. Potential concurrent diagnostic interruption identified by code review, not reproduced by owner. Central clue exchange and unsupported interactive models remain open.

RC.141 live 15:48:13 read-only probe found darkweb / ZeroLogon; no caches opened. RC.142 adds reset-scoped last bounded graph summary (count of observed hosts, including attempted/deferred hosts and Home, not full network coverage or authenticated host count), exposes pass readiness and Home visit outcomes in read-only --check, and reports successful local game-note authentication without candidate values. No changes to exploration depth, timing, auth selection, permissions or cache policy. Live graph/restart evidence, central clue exchange and remaining interactive models still pending.

RC.141 live Home Share refill PASS: 512 GB Home, read-only preview 97 threads; owner killed only tagged Share worker PID 18197; RAM fell to 53.15 GB used / 458.85 GB free. Share Manager independently relaunched tagged worker PID 18357; RAM returned to 445.15 GB used / 66.85 GB free (86.94%), 392 GB restored. Supervisor, Scheduler, Watchdog, Batch, Telemetry and Share Manager PIDs 1–6 unchanged. Manual worker-stop recovery verified; not a controlled periodic-job contention or remote broker restoration test.

RC.141 15:24:47 follow-up: ownership PASS, 95 rooted hosts, 20 targets, no other scripts, 340 observed/4649 planned within 6400, 25/25 Cloud hosts active (16 batch parents, 9 starters), 315 batch children, 90.49% RAM, 12,855 GB free. Earlier 14:37 FAIL and global mutation deferral ended after worker-21 upgrade; current recovery verified without manual intervention reported, precise orphan cause not established. Fleet-wide fail-closed guard unchanged. Home Share refill subsequently verified; exact remote contention/restoration evidence remains pending.

RC.141 completed 14:37:35–14:42:35 income window: global hacking $1.039b ($3.464m/s), sampled Cloud $1.032b (99.34% of global), batch $1.031b ($3.437m/s), starter $1.260m, Hacknet gross $9.591k, cash +$254.487m, liquid wealth +$254.462m. Two Cloud upgrades cost $784.796m in this window; ownership block and fleet changes confound attribution. Positive batch throughput and net cash verified; no matched optimization/ROI claim. Hourly rates are extrapolations, sample reconciliation plausible only.

RC.141 live 02:37:07 priority preview used actual owned augmentations, faction reputation and cash. Default Neural Wit Amplifier at Slum Snakes (2601.90 REP); temporary Hacknet Node Core Direct-Neural Interface at Netburners (8004.42 REP) and Kernel Direct-Neural Interface at Netburners (3004.42 REP) both selected at rank 0 with retain tracked work false. Shared ranking/retention policy verified read-only; no configured preference or actual work mutation in this test. Prior live tracked work and cross-faction switching already verified. Owner explicitly accepted Backdoor functionality on 2026-12-11; no separate RC.141 terminal-restoration trace was produced because no eligible hosts remained. Close gate 9 within this recorded acceptance scope; future restoration log remains available for observation. No runtime or permission changes.

RC.140 live 02:30:55 tracked Slum Snakes field work, auto work/switch enabled, Neural Wit Amplifier target deficit 2815.33 REP; 02:31:04 zero eligible normal backdoors; config preferredAugmentations empty. RC.141 adds read-only `baf faction --priority-check [exact augmentation name]` using the same selection and work-retention functions (no config/work change), and logs verified terminal restoration only after actual movement. Subsequent RC.141 acceptance recorded above; no reset or policy change.

RC.140 live matched benchmark, both started with current player None and ended VERIFIED 20/20 against Netburners 5x5. Baseline 14W/6L (70%), 320 samples mean 0.33 ms/max 11 ms, 233.6s; reply 11W/9L (55%), 300 samples mean 0.52 ms/max 7 ms, 219.9s. Baseline is the observed better win-rate choice for this tested setting; small sequential samples do not establish general superiority. Existing default reply unchanged. Matched strategy comparison criterion in TEST-PLAN met; gate 7 complete within recorded scope, not a claim of optimal play across all boards.

RC.140 live 02:23:38 automatic purchase succeeded: Hacknet Node NIC Architecture Neural-Upload from Netburners, $30.865m, ownership verified. Automatic purchase criterion met; policy-triggered reset remains disabled and untested. No new authorization.

RC.140 installed 3 changed/0 added, source committed, saved profile Supervisor resumed, version verified. Active-board benchmark refused twice as intended; --play completed existing game before both fresh-board tests.

RC.138 live 02:02–02:07: baseline started idle, 12 completed (7W/5L, 58.3%), 200 selection samples mean 0.28 ms/max 8 ms; reply started on the unfinished baseline board, 15 completed (7W/8L, 46.7%), 200 samples mean 0.49 ms/max 2 ms. Mixed-board reply is not valid comparative evidence. RC.140 adds explicit fresh-board-only `--benchmark` (1–30 completed games, 1000-turn safety ceiling), verifies opponent-specific counters after each completed game and refuses active boards; existing cycle/default strategy unchanged. Live matched benchmark subsequently verified (above). For future comparisons, finish any active board first with `baf ipvgo --play 200` (repeat only while active). Then run `baf ipvgo --benchmark 20 Netburners 5 baseline` and `baf ipvgo --benchmark 20 Netburners 5 reply` sequentially; accept only VERIFIED sessions. If the turn ceiling is reached, finish the board and rerun the benchmark.

RC.138 live 01:52–01:56: preview showed only NeuroFlux Governor ($5.144m); authorized auto pass made no purchase. Status confirmed NeuroFlux auto OFF, reset CONFIG DISABLED, 3 queued, cash $371.903m, TIX unavailable. RC.139 distinguishes policy-disabled NeuroFlux, budget limits and unmet eligibility; no purchase/reset permission changed. Actual automatic purchase remains pending.

RC.131 owner live evidence confirms scheduled Darknet cache collection awarded Formulas.exe, avoiding the quoted $5b purchase, and automatic Home upgrade 128→256 GB for $100.684m. RC.132 supports unique in-game FreshInstall, Laika and repeated-digit sorted clues; ambiguous puzzles still defer. Live RC.131 confirms Share RUNNING and positive HWGW throughput ($235,840/s global hacking). RC.132 allows managed default admission to reclaim exact Home Share worker for due jobs; broader coordination remains opt-in. Fault recovery and full Darknet acceptance remain pending.

RC.131 prioritizes Formulas.exe savings when all Cloud slots have at least 128 GB (or the game RAM cap if lower). All available cash up to the program cost is protected from managed reinvestment; the one 128→256 GB Home baseline upgrade may bypass that earmark when Formulas is the scheduled priority, retaining base cash and shared purchase admission. Incomplete or unknown fleet inventory retains existing pacing. No change to current workers or manual purchase permissions. Backdoor coverage includes company progression servers, one installation per scheduled pass; world daemon excluded. RC.130 six-hour chart retention accepted. Darknet cache reports now expose observed cash, WSE/TIX/4S data, program, stock and other reward details; scheduled exploration remains opt-in.

RC.130 addresses observed Share admission starvation: after 60 seconds of continuous RAM wait, allow Share an admission opportunity before ordinary periodic bursts when no other service needs launching; root remains first and existing RAM reserve remains intact. Idle share worker admission retries after 5 seconds. Live confirmation pending.

RC.129 tightens five advanced modules: refresh corporation office care quotes, reject ambiguous gang ascension outcomes, recheck Bladeburner strategy admission, verify exact Sleeve faction work type, and stop Stanek charging on layout changes. No access or authorization changes.

RC.128 filters unreachable prerequisite chains from augmentation priority, refreshes faction membership and configuration at work admission, excludes competing faction managers, and fails closed on unknown automatic purchase reserves. No authorization changes.

RC.127 ranks affordable Stock Manager orders by estimated risk-adjusted edge after fees and spread, recalculates each order before execution, and records cumulative paper buy commissions. Older paper positions without fee history retain the previous one-fee estimate. Live authorization is unchanged.

RC.126 adds optional IPvGO `baseline|reply` cycle strategy selection and reports measured selection time. Stock paper simulation verifies each checkpoint and stops on unexpected edits or invalid state. No live trading permissions changed.

RC.125 ranks legal IPvGO candidates with bounded tactical White reply simulation (top 12 candidates, vulnerable-chain liberties only). Ko remains game-owned; comparative win rate is not yet measured.

RC.124 checks live Darknet explorer capacity before copying and launching managed graph workers; blocked RAM is already included in the game's used RAM. IPvGO preserves small healthy friendly pockets unless capture or rescue warrants a move. Actual RAM savings and comparative win rate are not established.

RC.123 coordinates the managed sequential Darknet pass across branches using a bounded shared visit set, validated child result files and a strict missing-result stop. No shared ports or persistent credentials. The previous direct-child journal format is still readable; live game RAM, topology and result-transfer acceptance remain pending.

RC.122 extends the bounded Darknet visit ledger to each remote explorer host. Reset-scoped local snapshots contain only adjacent host names, outcomes and observation times; pre-attempt checkpoints prevent immediate replay after interruption. Global graph deduplication and live RAM/topology acceptance remain pending.

RC.121 re-probes local Darknet neighbors before each bounded selection, avoids repeated local attempts within a pass, and propagates the original Home pass owner PID to descendants. Direct Home child journal arguments remain compatible. Global graph deduplication and live topology/restart acceptance remain pending.

RC.120 adds MathML (bounded exact-integer arithmetic only, no evaluation of code) and OrdoXenos game clues, and corrects BellaCuore zero to the actual generator's `nulla`. Nine puzzle models have bounded support; non-exact and ambiguous cases remain manual. Live acceptance and whole-network discovery are pending.

RC.119 adds deterministic in-game Darknet puzzle decoding for DeskMemo_3.1, CloudBlare(tm), 110100100, BellaCuore (exact numeral), PrimeTime 2 (bounded factorization), and OctantVoxel (integer base), preserving empty-password support. Unknown or ambiguous puzzles remain manual. No credentials are persisted or printed; actual game acceptance remains pending.

RC.118 rejects invalid target and RAM snapshots and invalid preparation thread estimates, yielding before retry instead of spinning or launching an unsafe preparation. Partial preparation still drains surviving child PIDs before retry. Live HWGW acceptance remains pending.

RC.117 verifies exact cloud process identity immediately before each stop and confirms all replacement hosts are free of old managed workers before deployment. Unrelated jobs are preserved; partial stop defers deployment. Live HWGW acceptance remains pending.

RC.116 unifies remote Contract and Faction Advice worker ownership checks: duplicate brokers or Supervisors and malformed owner invocations block execution. Faction Advice also defers during stop/restart/restore. Live contention acceptance remains pending.

RC.115 extends ordinary cash-buyer scheduling to Gang development and Sleeve management; their purchases respect existing managed program savings. Routine recruitment/recovery remains outside the buyer queue. Actual unlocked API and RAM acceptance remains pending.

RC.114 coordinates Home and remote contract admission as one periodic task: Home-first priority, mutually exclusive launches and a shared cadence; the broker runs only with an enabled primary and a lower RAM requirement when Home cannot fit the primary. Live contention acceptance remains pending.

RC.113 adds a reset-scoped Darknet pass checkpoint and exact direct-child launch intent before dispatch; interrupted passes cannot immediately replay and unreadable surviving-child inventory blocks new passes. Unknown puzzle models remain manual. Watchdog disarms on any observed maintenance/lock, even while the old Supervisor is still present, and requires fresh post-maintenance observation. Live Darknet and maintenance acceptance remain pending.

See [remaining acceptance](Docs/REMAINING-ACCEPTANCE.md) for the next evidence and code blockers without repeating passed baseline checks.

RC.112 closes the known stock persistence code gap: live orders write a verified reset-scoped intent before mutation, revalidate after the write, and retain unresolved intents across script restarts. No automatic replay; explicit acknowledgement after inspecting the actual position and accessible order book is required. Paper mode unchanged. Live order interaction and profitability remain untested on the current locked account.

RC.111 extends narrow routine entrypoints to Gang recruitment/check and Bladeburner recovery/check. Shared recruitment verification and Bladeburner player-work/action/stamina guards are retained; advanced development, territory and BlackOp modes stay on full managers. Performance reports both actual RAM quotes. Live RC.109 full baseline: Gang 37.15 GB, Bladeburner 63.95 GB. New costs and unlocked API acceptance pending; no strategy or permission change.

RC.110: scheduled Corporation office maintenance and Sleeve recovery/check use narrow entrypoints sharing the existing policy helpers; `--manage` and other explicit advanced modes retain the full managers. Same logical manager identity, existing profile and locks, and shared corporate pass budget are preserved. Performance reports full versus routine actual RAM; acceptance includes narrow entries. RC.109 live baseline: full Corporation 422.95 GB, full Sleeve 65.05 GB. New actual RAM quotes and unlocked API behavior are not yet measured. No new permissions or strategy changes. An older separately installed updater may defer if a new narrow entry is currently running.

RC.109 owner-observed installed: 29 changed/3 added, saved profile resumed, 7 PASS/0 FAIL/0 WARN/1 PENDING (Share RAM). Live Cloud upgrade $4.928m and red negative cash-change chart verified. Resource ownership PASS (95 rooted hosts, 17 targets). Faction Advice remote broker costs 7.55 GB vs 7.25 GB primary and is correctly declined; zero free remote candidates. Contract Home path fits. See TEST-RESULTS.md for evidence and remaining limits. No further update needed for these documentation changes.

RC.109: optional shared cash windows retain observed tighter limits and longer durations even when the attempted purchase is denied. A reduction below already charged cash freezes further allowance without discarding charges. Default port remains disabled; a dedicated port is mandatory, mixed queues cannot be inspected non-destructively via the current FIFO protocol, and live cross-process acceptance remains pending.

RC.108: scheduled augmentation purchases join the ordinary managed buyer queue. Live stock purchases preserve the greater of the trading cash floor and current managed program savings, both when sizing a position and immediately before purchase. Unknown reserve data defers buys; selling and paper mode remain unchanged. No change to shared-port or coordinated ROI opt-in defaults. This covers additional cooperating BAF paths, not external manual transactions or corporate funds. Live locked-market and auto-purchase acceptance remain pending.

RC.107: `baf performance` reports placement policy for every registered module, actual Home script/broker/child RAM quotes, potential Home savings, and non-Cloud free-host counts. Explicit Home pinning is a current ownership/safety decision, not proof migration is impossible. Reports distinguish no savings, no fitting host, and a busy broker. No extra migrations or forced evictions; measured RAM and live execution evidence still needed. Acceptance recognizes the advice broker and rechecks the reset epoch after telemetry sampling.

RC.106: explicit remote placement allowlist with Home-first admission. Faction Advice can use a smaller Home broker and remote read-only snapshot on a rooted non-Cloud host with genuinely free RAM; no starter reclaim, spending or faction work mutations. Home keeps the reset-scoped publisher; fallback omits alerts and skips if the broker is not cheaper. Shared single-owner lease covers both brokers and surviving workers. Actual Netscript RAM savings, live fallback and broader manager migration remain pending. Older separately installed updater may require the brief broker pass to finish before update; reviewed updater source recognizes the new paths.

RC.105: Scheduler, REP and XP consumers share the remote contract RAM fence; a live child blocks admission even without its broker. Ambiguous multiple starter identities cannot be reclaimed; remote contract dispatch and REP resize revalidate process identity and capacity before mutation. Existing booster permissions and contract Home preference retained. General manager migration and live contention remain pending.

RC.104: managed fractional investment pacing admits one cheapest qualified discrete action when the normal budget cannot fit any, capped at half of unearmarked cash, with existing program savings, live price checks, utilization/ROI and purchase permissions retained. Coordinated ROI and hash-mode policies unchanged. Dashboard records candidate quote and separates no eligible candidate from budget rejection. Actual live purchase and comparative return remain pending.

RC.103: expose Supervisor queue causes (investment serialization, periodic launch limit, fallback suppression) separately from RAM waiting in Dashboard, Shell and status. Queue telemetry is fresh, reset-scoped and bound to the exact managed owner. Existing scheduling policy and health semantics unchanged. Share reclaim/resize verifies exact PID exit before launching a replacement. Runtime contention and broader arbitration remain pending.

Economy gate 2: owner RC.100 evidence showed $57.1m cash, $51.39m available, $25.695m Formulas reserve and an unowned $50m DarkscapeNavigator. RC.102 prioritizes the cheaper access unlock after ports, protects only 25% of available cash for distant Darkscape/Formulas targets and full remaining cost near affordability (80%). Home automatic growth proceeds toward 256 GB then responds to observed RAM pressure/admission, using fresh quotes and the existing investment profile. Last recorded investment-pass budgets and reasons appear in Dashboard. Bounded heuristic, not proof of optimal ROI or guaranteed time to Formulas. Live purchase and comparative acceptance pending.

Resource closure gates 1 and 3: RC.101 verifies starter exit before reclaim, records exact removed identity and restores a single starter at its original thread count before releasing the live broker lease when capacity, target and permission still match. Surviving remote contract jobs block Scheduler admission on that host even after broker exit. Ambiguous restoration defers to ordinary Scheduler recovery; no arbitrary eviction or new remote module permissions. Live contention and general manager migration remain pending. RC.100 remains installed until an explicitly reviewed corrective package is applied.

RC.100 consolidates RC.82–99 for one reviewed-SHA game update. See the [RC.100 update and acceptance runbook](Docs/RC100-ACCEPTANCE.md). Central telemetry now reports exact managed Supervisor presence, checkpoint status, sample count, age and observed script RAM as a separate read-only acceptance diagnostic; the original eight snapshot checks are unchanged. Deterministic collector lifecycle regression covers checkpoint, stop and same-epoch restore. This candidate is not Stable: the closure ledger retains 9 complete / 16 partial / 1 open, including implementation gaps as well as live tests. No new mutation authorization or game reset.

RC.99 adds a single managed Home income collector (5s observations, 30s checkpoints, six-hour retention), admitted at 128 GB or above only when the existing RAM reserve permits. Dashboard becomes read-only for history; both Overview and Income use the same checkpoint and navigation. Existing RC.94 data remains compatible. Long plots retain at most 964 selected extrema/endpoints while preserving segment boundaries and full statistics. When collector is unavailable the UI displays saved history and explicit status, not fabricated data; no offline or across-reset backfill. Live RAM, rendering and reopen acceptance pending.

RC.98 checks a consistent reset epoch and Source-File inventory before progression advice, and reports Home automation/maintenance/safety blockers when the sampled world daemon prerequisites pass. This is a read-only checklist, not a complete endgame or reset authorization; remote workers, stocks and actual completion route remain manual. No automatic BitNode transition; owner-approved transition and live progression acceptance pending.

RC.97 verifies Stanek placement against the exact observed layout identity, preserves existing fragments and rechecks geometry and maintenance before each placement. Existing charge verification and permissions retained; live layout/charge acceptance pending.

**Owner-requested chart standard:** Every historical chart must use bounded persistent history (target six hours), signed extrema-preserving plot reduction, reset isolation, honest gaps and historical navigation. Existing income charts share the RC.94 checkpoint; all other chart surfaces must be audited. Snapshot-only indicators are not historical charts. No unbounded storage, fabricated backfill or always-on collector at the expense of the low-RAM control plane. RC.99 implements shared collection for the audited in-game Overview and Income historical charts; live acceptance remains pending.

RC.96 refreshes Sleeve mutation admission, stops recovery on unverified outcomes, verifies installed augmentation inventory deltas and charges attempted purchases to the pass budget. Verifies idle crime assignment identity; existing recovery priority and faction strategy remain unchanged. Live SF10 API, RAM and performance acceptance pending.

RC.95 rechecks Bladeburner action identity, safety/maintenance and player-work admission immediately before action changes; refreshes explicit BlackOp readiness, productive estimates and recovery conditions; verifies observed action and skill level after acknowledgement. Existing permissions and strategy thresholds unchanged. Live unlocked API, action timing and comparative performance pending.

RC.94 persists up to six hours of observed Dashboard income rates in a compact, augmentation-scoped Home checkpoint. Restore on reopen, checkpoint every 30 seconds and on normal closure/Shell navigation; unobserved periods stay blank. Forced termination may lose the last checkpoint interval. Corrupt or foreign/unknown state is not silently overwritten. RC.94 was Dashboard-owned; RC.99 transfers ownership to the managed collector. No offline sampling or across-reset lifetime history. Live checkpoint and RAM validation pending.

RC.93 adds six-hour bounded Dashboard session history, time-range navigation, live return and a short-interval net cash rate that exposes losses hidden by the rolling average. Signed extrema are preserved when plotting long intervals. RC.93 was session-only; RC.94 adds same-epoch persistent checkpoints. No offline sampling; augmentation reset starts a new history. Live UI acceptance for this new change remains pending.

RC.92 verifies observed gang recruitment, equipment ownership, ascension multiplier increases and task/warfare outcomes; refreshes mutation admission and conservatively charges attempted equipment purchases against the pass budget. Existing strategy thresholds and explicit warfare permission remain unchanged. Live gang API and comparative performance acceptance pending.

RC.91 refreshes Corporation mutation admission across discretionary spending, staffing, production settings and research; validates hired employee counts and exact assignment deltas, and rechecks product development eligibility immediately before spending. Existing company-only budget, opt-in strategy and no-discontinuation policy retained. Live Corporation acceptance remains pending.

RC.90 verifies faction membership, started work and donation reputation outcomes, checks fresh scheduled join permissions and rechecks backdoor admission immediately before installation. Existing city policy, manual work preservation and augmentation permissions remain unchanged. README now explains the problem, logical architecture and technical trade-offs. Live Singularity acceptance remains pending.

RC.89 checks live stock execution against exact observed long-share changes and unchanged short exposure, stops the current session on ambiguous results, validates the symbol inventory and final liquidation snapshot, and rechecks safety/maintenance gates before live mutations. Explicit live confirmation and liquidation scope unchanged; persistent ambiguity recovery, live orders and profitability remain pending.

RC.88 verifies IPvGO turn responses against the current player, rejects malformed boards and legality masks, rechecks the exact board/mask before submitting a move or pass, verifies new board transitions, and defers mutations during maintenance and safety locks. Manual check remains read-only. Existing tactical heuristic and explicit permissions unchanged; live game result and comparative strategy acceptance pending.

RC.87 bounds automatic local cache attempts to 16 per pass with rotation, checks cancellation again before probing, waits after a safety gate changes during a checkpoint, and defers further Home exploration while a directly launched child's exit remains unverified. Explicit manual cache collection is unchanged. No new puzzle model, whole-network ledger or cross-restart orphan recovery claim; live cache/session acceptance remains pending.

RC.86 prevents incomplete HWGW/preparation launches from overlapping the next wave: every returned child PID is drained even after a failed cancellation; a restarted loop waits for existing same-target children on its own host. Invalid timing and thread quotes are rejected. Existing protocol and timing constants unchanged; live timing, fault and comparative income acceptance remain pending.

RC.85 strengthens the optional shared spending ledger: retain opening duration and surplus, prevent shorter settings from resetting a live window early, and enforce tightened aggregate fraction limits. Malformed productive ROI estimates are excluded. Existing defaults and permissions unchanged; actual shared-port and comparative ROI acceptance remain pending.

RC.84 hardens remote RAM coordination and Scheduler replacement recovery: ambiguous broker identity blocks reconciliation, unknown starter protocol prohibits reclamation, and a failed replacement can restore one exact original worker under fresh policy and capacity checks. No general manager migration, new permissions or global atomicity claimed. Live contention and failure recovery acceptance pending.

RC.83 hardens automatic augmentation purchase and reset admission: exact unique managed controller identity, fresh policy and cash checks, verified queued ownership after purchase, and read-only policy/threshold diagnostics. No new spending or reset permission. RC.81 BN4 authorized manual reset and callback resume passed (eventual 8/8 acceptance); scheduled purchases and policy-triggered reset remain unverified. See TEST-RESULTS. RC.82 Watchdog live validation remains pending.

RC.82 adds an independent managed Supervisor Watchdog on Home (64 GB admission floor and ordinary command reserve). It only recovers a previously observed managed Supervisor, waits for a confirmed absence, limits recovery to three attempts with cooldown, and blocks recovery during lifecycle maintenance, reset and safety locks. It does not change the saved profile or kill unrelated processes. Explicit stop/restart stops Watchdog first. Refresh the reviewed updater tool separately as documented before the next managed update; the previous updater recognizes the registry entry but does not stop it first. Live fault, RAM and lifecycle acceptance for this new component remains pending; do not repeat already accepted RC.81 scenarios unnecessarily.

RC.81 128 GB live Scheduler/worker auto-recovery and explicit Supervisor recovery passed, with managed updater resume and 8/8 acceptance. Independent watchdog was absent in RC.81; RC.82 implements it, with live validation pending. See recorded reset/resume evidence and remaining gates.

RC.81 low-RAM stop and Bootstrap health passed in the game at 16 GB; automatic handoff and ownership-preserving stop/restart passed at 32 GB with positive measured income. Final clean RC.81 8 GB setup and native inspection of BAF-generated live worker diagnostics passed; gate 21 complete. At fully occupied 8 GB, inspect ps, stop the exact current Bootstrap phase PID using native kill PID, then run /Core/Bootstrap/stop-workers.js. Never use killall.

RC.80 corrects misleading terminal Bootstrap health/status at low RAM. Clean branded RC.79 setup, 8 GB stop/restart and 16 GB capacity transition observed; further live diagnostics and recovery acceptance pending.

Dashboard / Shell gate 20 accepted by owner (live controls and positive chart; negative color accepted by source review). No further cosmetic work planned.

Clean BN1 128 GB: acceptance 8/8 before and after ordinary stop/restart, 62 managed processes stopped, saved profile resumed, share admitted automatically and a real Compression I contract solved. Remaining low-RAM and fault/reset acceptance is separate.

Clean BN1 64 GB live acceptance: 7 PASS / 0 FAIL / 0 WARN / 1 PENDING (share WAITING RAM); 300-second hacking $29.896m, Hacknet gross $4.642m, net cash -$3.550m after investments. Combined gross extrapolation $414.449m/h, Cloud sampled contribution 52.09% of hacking. Not a controlled ROI comparison or full stable certification. See TEST-RESULTS for evidence and remaining criteria.

RC.79 live Logs and investment histories accepted by owner. Tool-only updater correction reviewed and merged; live refreshed-tool resume test remains pending.

RC.79 adds a read-only Logs tab, individual process log navigation, and bounded reset-scoped investment histories in Cloud/Hacknet. Logs are polled for the selected process only; recent process retention is game-limited. History starts at RC.79, records successful operations, and may omit interrupted passes. No purchase policy or profile changes.

- **12 complete / 14 partial / 0 open** across the existing 26 work gates. See the [current matrix](Docs/FINAL-CLOSURE.md#current-owner-facing-status--rc150-candidate).
- RC.15–16: actual 30-type contract acceptance and source rollback/reapply; RC.17–19: managed resource ownership, four Booster modes, measured reports and interruption recovery; RC.20–21: UI, Help and fresh resource admission safeguards.
- RC.21 live: seven changed files, saved profile resumed, 8/8 acceptance, 96 rooted hosts, 28 targets, 4,570/6,400 observed cloud processes and 6,397 allocated parent slots. No observed ownership conflict. This does not establish throughput improvement or exercise all opt-in purchase paths.
- General RAM/cash arbitration, comparative HWGW/ROI, advanced/unlocked modules and new recovery/reset paths remain open; previously accepted 8/16/32 GB and UI scenarios are not automatically reopened. Infiltration gameplay remains manual. No Stable claim.

For measured income use `baf income 300`; for a read-only modeled target/quota comparison use `run /Manager/Hacking/cloud-batch-manager.js --check --joint-check` (see current manager usage). Low RAM utilization alone is not a throughput failure: batch count is bounded by process quota, timing and RAM. Do not raise the budget solely to fill RAM.

## Planned implementation and acceptance milestones

This is the historical proposed RC.50–60 sequence, not the current release schedule or a completion promise. Each candidate needs CI/security and appropriate game acceptance before closing a work gate.

| Candidate target | Scope | Work gates |
|---|---|---|
| RC.50 | Shared remote placement and diagnostics; expand distributed manager infrastructure | 1, 3 |
| RC.51 | Income feedback and investment optimization | 2, 4 |
| RC.52 | Darknet | 6 |
| RC.53 | IPvGO | 7 |
| RC.54 | Stock | 8 |
| RC.55 | Faction and augmentation | 9, 10, 16 |
| RC.56 | Corporation | 11 |
| RC.57 | Gang | 12 |
| RC.58 | Bladeburner | 13 |
| RC.59 | Sleeve and Stanek | 14, 15 |
| RC.60 | Integrated acceptance, clean 8 GB and UI/lifecycle checks | 18, 20, 21, 26 |

Gate 17 (Infiltration) CLOSED on 2026-12-11: owner approved advisory-only scope after RC.136 live preview of 35/35 locations, eight eligible at difficulty 3.49. Gameplay remains manual. No automatic reset, new spending permission or unsupported game action is implied by this plan.

## Release history and policy guidance

See [historical README notes](Docs/README-RELEASE-HISTORY.md), [CHANGELOG](CHANGELOG.md), [ROADMAP](ROADMAP.md), [resource policy](Core/Resources/README.md), and [test evidence](TEST-RESULTS.md). Historical candidate descriptions do not override current policy or acceptance results. Existing profiles and opt-in defaults remain unchanged.

RC.31 candidate: `baf start --invest --advanced` opts into managed growth. Home advice is bounded to the early 128 GB target; auto-upgrade uses real Singularity quote and common spending guard, otherwise a deduplicated in-game alert uses the standard-node estimate from 3.0.2. Bootstrap with explicit --invest may purchase one starter cloud server in a separate RAM-checked spawn phase; ordinary bootstrap remains advisory only. Hacknet and cloud are bounded scheduled passes; cloud purchases require an active Scheduler or Batch Manager. Live acceptance pending.

Early program progression (RC.31 candidate): `--invest` authorizes TOR and port-program purchases when Singularity and RAM permit, without enabling backdoor or augmentation reset. The ordinary startup profile and 8 GB bootstrap provide deduplicated manual purchase/free-creation advice. Cloud saves for TOR + BruteSSH, then prioritizes currently affordable port tools without waiting for all five. Live RAM, notifications, phase transitions and purchase execution still require verification.

RC.31 live evidence: automatic TOR, BruteSSH, FTPCrack and first Hacknet node purchased; idle Home 15.20/32 GB; Batch Manager 15.05 GB (25 GB saved); cloud seed 7.85 GB; Bootstrap 18.00 GB including unexpected 10 GB codingcontract.attempt RAM charge. RC.32 removes suspect local identifiers, separates lightweight root planning and bootstrap ownership and schedules root every 60s. Actual corrected RAM and cloud/clean-start acceptance remain pending.

RC.33: read-only early faction advisor and Dashboard Factions tab; default managed advice and RAM-checked sequential bootstrap advice phase. `--advanced` explicitly enables existing faction automation (preserves city-group and player-work safeguards); augmentation purchases/resets retain separate permissions. No real 8 GB or faction acceptance yet.

RC.34: RC.33 live mem confirmed Bootstrap 8.00 GB, faction phase 7.75 GB, Home advisor 4.55 GB, 12 newly rooted hosts, CyberSec recommendation and 15.20 GB idle Home. Prioritize Scheduler, independently schedule Home buyer, add first-cloud fallback under existing investment permission and protect program reserve, rename Hacknet local attempt identifier. Actual clean 8 GB start, purchases and income remain open.

RC.37 candidate: managed program passes acquire up to six affordable port steps with fresh quotes and report budget blockers. Managed Cloud fallback buys one largest affordable host per pass only when previous hosts have starter workers and no whole-thread idle capacity; coordinated ROI and batch remain full-manager responsibility. Ordinary Hacknet fallback makes up to twelve positive 24h ROI upgrades, not hash server upgrades. Early full manager fractions 15% Hacknet / 35% Cloud; near-term port program savings protected. Faction join split from work/donation, backdoor ordered before faction work and manual guidance kept even if script RAM appears sufficient. Existing city/work/reset safeguards retained. Actual RAM, spending rate, backdoor and faction acceptance pending; no gate count changes.

RC.36 startup hotfix: RC.35 live update applied, but start rejected Manager/Faction/faction-manager.js as missing/invalid and no Supervisor or Scheduler remained. Bitburner 3.0.2 RamCalculations.ts resolves direct named re-export module references differently from regular imports; replace relative re-export with ordinary named import and local export. Rename local travel helper to avoid suspected 4 GB sleeve.travel RAM charge. Optional invalid modules no longer prevent ordinary core startup; retain explicit warning and strict core/legacy takeover validation. Game RAM and restored income must be verified. Distributed Manager architecture remains open.

RC.37 candidate: initial distributed manager implementation for contracts only. Home broker uses a bounded remote inspection/submit job, selects one rooted non-cloud host by actual per-host RAM, may temporarily reclaim only exact scheduler-owned starter workers after staging, and retains authoritative failed-contract ledger on home before submission. Remote job revalidates contract identity, remaining tries and live broker/supervisor ownership. At most one candidate per 10-minute pass; no remote state/config writers, no migration of spending or player-work managers, no coordinated ROI reclamation. Manual/full home solver serialized against broker. Stop/update recognizes job path. Real RAM, remote placement, worker restoration, rewards and 8 GB execution remain unverified.

RC.38: RC.37 live acceptance confirms remote contract inspection/submission on iron-gym (25.05 GB job, 7.65 GB home broker), $25m remote reward, local contract rewards ($175m cash), automatic Home 32→64→128 GB, relaySMTP and HTTPWorm purchases, CSEC backdoor, CyberSec hacking work, Hacknet growth to four nodes and 21 additional roots. Manual purchase/upgrade advice was emitted shortly before successful automated purchases. Add reset-scoped 120s grace for affordable managed purchase opportunities before manual fallback; recheck current ownership, price estimate/cash and running buyer. No API/permission retains immediate manual advice. Bootstrap unchanged, Home 128 GB early cap unchanged, Cloud ownership/throughput and reclaimed-worker restoration still unverified. No gate count change.

RC.38 follow-up: observed unnecessary faction work advice while CyberSec work was active. Managed advisor now separates join/work guidance and suppresses work popup if current work is active or unknown. Backdoor permits matching reset-scoped managed faction work without stopping it (3.0.2 Singularity.installBackdoor does not terminate current work); other work and Bladeburner protections retained. Full Hacknet manager precedes fallback; suppress fallback for a full-manager launch interval; ordinary fallback cap 48 rather than 12, 15% surplus fraction retained through 128 GB with same 24h ROI and cash/program protections. Managed Cloud successful purchases now print to terminal. Actual Cloud ownership, capacity and income still need read-only verification; no increase to Cloud spending. No new augmentation/reset permissions.

RC.46 candidate: RC.38 live snapshot confirms 128 GB home, 25 purchased Cloud hosts, 12 logged Cloud upgrades, avmnite-02h backdoor success while CyberSec work continued, healthy process snapshot. Performance audit flagged Cloud starter workers (25 observed / 9 planned), no batch children at sample time. Preserve existing starter workers when Batch cannot assign unique targets; Scheduler may resize an exact retained starter on managed cloud hosts, never claim an empty or batch-owned host while Batch runs. Audit counts legitimate managed starters in Scheduler target domain and includes them in process budget, retains conflict/unknown checks; mode line distinguishes starter, managed normal and batch parents. Full distributed Manager extension deferred. Actual throughput, migration/resize race, remaining idle capacity and clean 8 GB startup need live verification.

RC.39 follow-up: owner screenshot showed SQLInject ($250m) blocking all utility program purchases despite $51–56m balance, and Cloud upgrades spending down cash. Scheduled program passes no longer abort utility buying when a port step is unaffordable; use actual available balance after configured reserve and $1m minimum reserve, preserve affordable port earmark, keep manual 25% policy unchanged, and exclude port programs from the scheduled utility loop. With Home >=128 GB and all Cloud slots filled, enabled program automation temporarily saves for missing SQLInject ahead of managed Cloud upgrades and ordinary Hacknet investments (hash branch unchanged). Existing income workers continue; early infrastructure growth remains unchanged. No automated program creation or augmentation permissions added. Real purchases and recovery of investment cadence remain pending.

RC.46 candidate: RC.39 owner evidence confirms four utility purchases ($27m), process health PASS, resource ownership PASS (25/25 Cloud processes), fleet utilization 97.38% versus prior 89.95%, free Cloud RAM 37.7 GB. No throughput or long-term saving acceptance yet. Income Analyzer now counts direct managed starter/normal workers as well as batch hack children, reports separate mode totals and worker presence; bounded recent history and boundary effects still apply. Explicit --advanced enables idle-only free creation for missing port programs and Formulas when unaffordable and actual creation level met; existing player work and active/unknown Bladeburner actions preserved. Scheduled buyer avoids buying the program currently being created. No automatic BitFlume, forced work interruption, reset or bootstrap changes. Actual creation, RAM and income measurements pending; no gate count change.

RC.46 candidate: read-only BitNode advice distinguishes completing the current run from abandoning through BitFlume; reports file presence and warns that early exit is not a completion reward. Add SF5 permanent Formulas/Intelligence and SF1 starting Home RAM goals, and expose nominal owned SF4 Singularity RAM multiplier (active overrides may differ). Expand idle-only advanced free program creation to four create-able utility programs using actual runtime requirements; individual unavailable quotes fail closed. BitFlume creation remains manual by default, no automatic transition or reset API, no Darkscape creation (game has no recipe). Gate 16 and 9 still partial pending live acceptance; 26-gate counts unchanged.

RC.46 candidate: suppress recurring scheduled port-budget terminal notices using the existing reset-scoped program-attempt record; changing available cash alone is not a new blocker. Scheduled utility quotes, creation-in-progress and pass summaries go to script logs; purchases and real errors remain visible. Explicit program preview/manual apply remain detailed, and an empty pass is not a terminal success. Routine managed faction preserved-work/no-target messages go to script logs. No change to purchase authority, budget, popup fallback or contract gate counts. Live quiet-operation and subsequent purchase notification acceptance pending.

RC.46 candidate: RC.42 owner log confirms clean managed startup, 25/25 Cloud workers, 97.38% Cloud RAM, ownership PASS, 128 GB Home and a transient 91.8 GB free snapshot with four CLI processes. Initial admission telemetry still deferred Cloud, cloud-seed, Batch and Share; no evidence yet of permanent starvation. Managed Supervisor now gives previous deferred/queued work age-based priority, keeps hacking/root first and share last, preserves full/fallback and buyer/advisor pair ordering, caps successful periodic launches to four per tick on Home <=128 GB, and prevents managed cloud seed from duplicating a full Cloud launch interval. Queued periodic jobs do not claim RAM failure and do not consume their interval before launch. Manual/pilot scheduling and opt-in share reclamation unchanged. No remote stateful manager migration in this release. Live fairness and quiet operation still pending; no gate count changes.

RC.46 candidate: shared reset-scoped remote RAM reservation protocol for the Contract Broker and Scheduler. Broker publishes a verified 45-second host-specific lease before reclaim/dispatch and rechecks it before mutation and throughout its bounded remote job. Scheduler skips the reserved host (including post-copy revalidation), continues other hosts, and can refill it on a later pass after release, expiry or owner exit. Malformed active lease state blocks scheduler reconciliation while the broker is alive; it does not kill existing workers. No remote spending/stateful manager migration, no authentication or atomic arbitration of manual processes, no Cloud reclamation. Gate 1/3 still partial; live contention/restoration and 8 GB acceptance pending.

RC.46 candidate: expose `baf upgrade` as an alias of the existing staged updater, preserving preview/ref validation and saved-profile resume for an already running managed system; a stopped system remains stopped. No duplicate update transaction or tools self-update. Add `baf check` to run status, health and performance sequentially with bounded RAM waiting and timeout, no process kills or mutation, followed by Home RAM/process snapshot. Reports diagnostic exit separately from actual verdict; an interrupted/failed step is not a health pass. Extra runner RAM may limit low-capacity checks; individual commands remain supported. Actual upgrade/resume and sequential diagnostics pending live acceptance; source updater already has a completed recorded gate. Distributed manager migration remains open.

RC.46 candidate: managed early economy (Home RAM, program purchases, Hacknet and Cloud including fallbacks) admits at most one buyer per Supervisor tick and waits for any previous buyer to exit; queued buyers retain age and do not consume their interval or create false RAM errors. Manual/pilot scheduling and explicitly enabled coordinated ROI offer workflow remain unchanged. Apply the same reset-scoped program savings policy to hash server investments (hash sales continue), Cloud seed and fresh ordinary Hacknet purchase checks; preserve prior pass reserve if stricter. No automatic port allocation, global atomic cash budget, or new spending permissions. Advanced economy managers remain outside this serialization. Actual growth, hash conversion and contention acceptance pending; contract gates 2/3 remain partial.

RC.47 candidate: low-RAM `baf start` (Home <=16 GB) selects Bootstrap only when measured core capacity cannot fit and the Bootstrap itself fits after dispatcher exit. Accept and preserve explicit --invest / --advanced flags across isolated Bootstrap phases and managed handoff; no automatic destructive permissions, and unsupported flags do not silently redirect. Cloud seed checks resume capacity before spawning Bootstrap. Direct Bootstrap entry remains available. Existing measured 8.00 GB Bootstrap was RC.33, not RC.47; actual clean 8 GB install, current RAM and income/handoff acceptance still open. No gate count changes.

RC.48 candidate: when Formulas becomes available, preserve verified singleton normal/starter workers on Cloud hosts below the minimum four-child HWGW RAM threshold; retain their process budget and reserve exclusive normal targets from batch assignments. Existing ownership and staged deployment checks remain; small-host fallback does not create new workers or move active waves. Disable mixed-fleet batch-only ROI feedback rather than publish misleading fleet rates. Normal target ranking uses the standard worker's actual 0.5% hack-thread cap (minimum one thread), not its entire allocated thread count; this remains a heuristic, not measured income. Live mixed-fleet transition, throughput and optimization gates remain open.

RC.49 candidate: Supervisor distinguishes disabled/paused/unavailable/observing/earning/stalled hacking counter states, handles an unavailable counter without exiting, and resets observation on counter decrease. Scheduling-pass exceptions retry against fresh inventory using bounded exponential delay (15–300s); authoritative schedule and retry writes retain fail-closed behavior. No worker kills or automatic reset on a stalled counter. Reset-scoped PID/freshness-checked runtime telemetry appears in baf health, separate from process health. Existing service restart and safety locks retained. Live failure injection/recovery and throughput validation pending; gate 18 remains partial. No contract count changes.

RC.50 candidate: extract reusable remote host capacity inventory and guarded starter-only reclaim from Contract Broker; recheck current cloud membership, server/root status and live lease before mutation, and report active reservation in baf health. Contract Broker remains the only remote job coordinator; no additional stateful manager has been migrated. Shared infrastructure and tests do not establish general migration or live restoration. Update current README status and planned RC.50–60 milestones; preserve historical evidence and unchanged 7/17/2 counts.

RC.51 candidate: coordinated Cloud ROI now requires a fresh whole-fleet HWGW income sample with the same live Batch Manager PID, exact per-host batch parent identity/target/quota and RAM, and a 20–90 second stable observation window. Mixed/idle fleets and old samples cannot authorize modeled reinvestment; recheck the sample after awaited offer publication. Invalidate feedback on failed staging/sampling when state remains writable. The first-server exemption now selects the exact feasible bootstrap purchase (minimum worker RAM for managed mode). Existing default growth policy and opt-in permissions unchanged. Recent-script sampling remains bounded and the 25% marginal scaling is a heuristic, not a guarantee or comparative ROI proof. Gate 2/4 remain partial; live feedback and purchase acceptance pending.

RC.52 candidate: Darknet exploration distinguishes game authentication timeout, disconnected target and lost PID-scoped session; revalidate connection/session before staging and again before worker launch. Bound each explorer to eight inspected neighbors and two child launches per pass, retaining existing depth/deadline limits and rotating eligibility. Managed exploration pauses during full booster sessions and package/system operations as well as existing safety locks. Only the already supported empty-password game puzzle remains automatic; additional puzzle models, deeper topology and live cache/recovery acceptance remain open. No new spending, destructive network actions or automatic resets. Source API checked against Bitburner 3.0.2 (5b36fe2), NetscriptFunctions/Darknet.ts and DarkNet/Enums.ts. Gate 6 remains partial.

RC.53 candidate: IPvGO uses a conservative friendly-eye preservation heuristic while preserving existing capture/rescue priority and game-provided move legality. Invalid board/legality data stops mutation, not an automatic pass. Explicit play/cycle may pass if no suitable non-eye move exists; apply remains no-auto-pass. Observe per-opponent wins/losses via game stats before/after the requested run, including early stop; distinguish new boards from completed games and report N/A for missing/reset counters or no completed matches. No new automatic scheduling or cheat actions. Heuristic is not a complete life/death or search solver; comparative live win rate and strategy acceptance pending. Gate 7 remains partial.

RC.54 candidate: Stock Manager validates combined long/short share capacity and position snapshots, pauses new live buys on existing shorts or visible open orders, avoids selling symbols with open orders, and blocks automatic live mutation when expected/unknown order access cannot be verified. Known locked limit/stop capability remains compatible with ordinary TIX long trading, explicitly labeled as an unverified book; no claim of an empty book. Actual size-sensitive purchase quote feeds the existing risk heuristic, and fresh productive cash reserve is preserved. Explicit long liquidation does not cancel orders or close shorts; affected symbols remain pending. Paper selling cannot create negative cash solely through commission. No real-money trading or new in-game permissions. Live risk/order interaction and comparative profit acceptance pending; gate 8 remains partial.

RC.55 candidate: The Red Pill becomes an explicit reachable faction reputation priority (still never auto-purchased); check reports rep readiness separately. Existing manual work and default auto-switch-off behavior remain intact; enabled switching may prioritize a reachable endgame reputation goal. Scheduled augmentation purchase requires saved profile permission, config permission and a unique managed Supervisor, checks exclusive operations and protects current program savings. Status displays actual queued augmentations when Singularity is available. No automatic endgame purchase, new reset permission or BitNode transition. Live faction work, purchase and reset/resume acceptance remain pending; gates 9/10/16 stay partial.

RC.56 candidate: Corporation management assigns only unassigned employees into existing staffing deficits, including after office expansion; never reduce existing assignments. Validate employee counts, verify job/office/warehouse/factory upgrade results, and defer office expansion while unassigned staff remain. Treat numeric zero/failure as a rejected discretionary spend (quoted budget remains charged conservatively). Office care avoids empty offices and respects actual energy/morale caps. Use the documented Division.industry field (legacy type fallback). Existing management permissions, company-only budget and no founding/product deletion/share actions retained. Unlocked corporation API and actual profit/staffing acceptance pending; gate 11 remains partial.

RC.57 candidate: Gang Manager coordinates wanted reduction at team level, retaining current reducers until penalty recovery, escalating by one member per normal pass (full emergency response below 80%), and prioritizing respect-generating eligible tasks while recruitment is incomplete. Preserve territory warfare assignments and skip ascension during active warfare; revalidate task changes and report observed per-cycle wanted/respect/money data. Task difficulty and base-gain rankings remain heuristics rather than formula-backed yield predictions. Existing explicit warfare and spending permissions unchanged. Unlocked gang API and comparative live income/recruitment/recovery acceptance pending; gate 12 remains partial.

RC.58 candidate: Bladeburner requires at least one complete remaining Contract/Operation (documented count may be fractional), validates success bounds when present, and invests in one existing allowed skill during a preserved regular action in manage mode instead of waiting indefinitely for idle. With advancedStrategy enabled, Field Analysis can refine uncertain success estimates and be replaced by a subsequently safe productive action; this opt-in mode may also replace a manually started Field Analysis. Existing recovery/diplomacy behavior, player-work protections and explicit BlackOp-only authorization retained. No automatic BlackOp or BitNode transition; unlocked API, live stamina/reputation and success-rate acceptance pending. Gate 13 remains partial.

RC.59 candidate: Sleeve recovery uses fresh stats and documented RECOVERY/SYNCHRO task identities; retain continuing tasks and verify new assignments. Idle faction planning prioritizes reachable Red Pill reputation without changing acquisition/reset permissions; augmentation buying samples current sleeve stats. Stanek charging ranks existing non-booster fragments by cumulative effective threads (numCharge × highestCharge), verifies observed charge increases even when normalization changes, and isolates individual failed/changed fragments while retaining the existing cancellation guard. No layout deletion or new spending permissions; charging observation is not exclusive attribution or proof of optimal layout. Live unlocked Sleeve and Stanek acceptance pending; gates 14/15 remain partial.

RC.60 integrated acceptance candidate: extend the existing eight-check snapshot with reset epoch coherence, capability/source-file context, per-module profile/access/RAM/process readiness and static bootstrap/control RAM estimates. No additional live gate is marked complete by these observations. Add the integrated RC.43–60 deployment and acceptance checklist, preserving the existing 26 gate criteria, default permissions, and separately distributed package tools. Current save evidence, clean 8 GB, unlocked modules and comparative throughput remain pending. This is an acceptance candidate, not Stable certification.


RC.60 recovery hardening: retain pending schedule checkpoints on persistence failure, pause new admissions without stopping existing workers, report active admission failure in acceptance, re-sample handoff RAM after awaited operations and reject invalid RAM usage. No new permissions; live fault injection and actual 8 GB acceptance remain pending.


RC.61: reject duplicate starter process identities and invalid worker RAM quotes in remote placement; re-sample capacity and ownership before each reclaim and after the final mutation; multiple active contract brokers fail closed even without a lease record. No general remote-manager migration, cross-process atomicity, new permissions or live acceptance claimed. Existing gate counts unchanged.


RC.62: apply the current productive reserve only once at stock purchase admission; compare competing productive offers against shared surplus instead of the requesting manager's private budget, while enforcing its actual fraction and reserve; reject temporally inconsistent published offers. Existing coordinated ROI opt-in unchanged. Published competitor quotes remain estimates with bounded freshness, not atomic commitments; live comparative ROI, global allocation and stock profitability remain pending. Gate counts unchanged.


RC.63: account for retained unassigned large-host starter workers inside the cloud process budget, using actual assigned quotas; preserve eligible starters only if remaining slots allow, otherwise retire via existing staged replacement. Read-only plans count these workers. Coordinated live migration requires exact current fleet/owner feedback and matching assignment signature, including after staged copies. Reject duplicate host/PID records and invalid worker thread counts. No new default policy or measured performance claim; actual HWGW throughput and full resource coordination remain pending. Gate counts unchanged.


RC.64: checkpoint home-neighbor visit observations even on traversal failure; retry pending checkpoints before further passes in the same manager invocation. Recheck cancellation after server details and before child launch. Verify child termination after interruption, record deferred visits and end the pass if cleanup cannot be verified. Existing sessions and empty-password game puzzles only; no additional puzzle models, complete tree cleanup, persistence across a failed write plus process exit, or live acceptance claimed. Existing opt-in and gate counts unchanged.


RC.65: IPvGO scores the worst immediate shared-liberty capture threat across friendly chains, penalizes newly exposed losses, avoids nonpositive-scoring legal moves (apply stops; play/cycle uses existing pass policy), and rejects unsafe aggregate result counters. This remains a bounded tactical heuristic, not a full Go solver or measured win-rate improvement. No automatic scheduling or permission changes; live comparative acceptance remains pending. Gate counts unchanged.


RC.66: recompute stock purchase budget from fresh current cash, position values, reserve and concentration limits for each buy. Reject malformed or short-containing portfolios and nonfinite exposure; reduce an oversized purchase using bounded actual execution-quote search and recheck its cost. Existing forecast and friction guards, live opt-in, locked/open-order and long-only policy retained. No new trading permission or live profitability claim; actual game acceptance remains pending. Gate counts unchanged.


RC.67: revalidate Faction invitations and city membership before each join; reject unknown or externally changed player work, and prefer affordable reputation targets over unaffordable existing managed work only when auto-switch is already allowed. Respect maintenance and existing safety locks. Refresh exact Augmentation membership, price, reputation, prerequisites and ownership before buying, retaining existing NeuroFlux and Red Pill restrictions. Existing opt-in and reset permissions unchanged. Live progression, purchase and reset acceptance remain pending. Gate counts unchanged.


RC.68: verify current corporate profitability for office/factory expansion and product development; reject invalid accounting, stale staffing plans and changed product inventory. Gang development pauses during active/unknown warfare, excludes territory members from ascension/equipment, refreshes ascension eligibility and exact equipment quotes, rejects invalid equipment multipliers. Conservative development policy only; no new permissions, explicit warfare policy changes or quantified profitability claim. Live corporation/gang strategy comparison remains pending. Gate counts unchanged.


RC.69: preserve existing Bladeburner operations even during low stamina, reject unknown current actions and impossible BlackOp health/stamina, and refresh productive action eligibility before launch. Sleeve purchases and idle assignments require current health/synchronization, unchanged purchase quotes and verified faction/crime assignment. Stanek rejects malformed definitions and ambiguous charge coordinates, rechecking permission before each charge. No new default permissions or layout deletion; live acceptance and comparative strategy performance remain pending. Gate counts unchanged.


RC.70: validate complete Source-File inventory before unlock advice, reject contradictory entries and invalid daemon root/skill observations. Infiltration rejects malformed or duplicate locations and invalid ranking rows, adds non-dominated alternatives by difficulty, clearance count and requested total reward. Both remain read-only advisory; no BitNode reset, infiltration minigame execution or automatic reward collection is enabled. No measured success probability or runtime acceptance claim. Gate counts unchanged; Infiltration gameplay remains open pending supported API or explicit scope decision.


RC.71: Dashboard and Shell health use the same maintenance pause classification as terminal health and display verified Supervisor income/admission status. Reject contradictory runtime telemetry and invalid income samples; neutral unknown/measuring and warning recovery states remain distinct. Retain a newer checkpoint staged during asynchronous persistence. Four regression tests. Existing read-only Shell permissions unchanged; live UI clicks, actual interruption and throughput acceptance still pending. Gate counts unchanged.


RC.72: validate fresh phase replacement RAM across Bootstrap and sequential advice/investment helpers; reject impossible self RAM, missing scripts and stale free capacity. Scheduler validates worker PID/thread identity and confirms termination before replacement. If an adopted single bootstrap worker's managed launch returns failure, attempt to restore its exact protocol at no more than its original threads, only while the host and original target remain eligible. This is best-effort, not atomic recovery; failed or unsafe restoration remains reported for subsequent inspection. No permission/profile changes. Actual clean 8 GB RAM and handoff acceptance remain pending on a separate save. Four regression tests; gate counts unchanged.


RC.73: add CI architecture regression checks for released file checksums, package-local static imports, route overrides, registered capabilities, default permissions and closure ledger consistency. See the [architecture and closure audit](Docs/RC73-CLOSURE-AUDIT.md) for remaining implementation and live-evidence blockers. No feature scope or gate counts changed. Stable remains blocked.


RC.75 corrective candidate: RC.74 live update and saved-profile restart passed; 51/51 entry points, coherent 8/8 snapshot, BN4 128 GB Home, income window $1.858m/120s vs RC.42 $1.594m/120s. Fifteen Cloud hosts remained empty after restart (10 unique normal assignments; old starters removed by updater). Recover empty normal-mode hosts with Scheduler-domain starter protocol under process ceiling and verified ownership, without changing batch target exclusivity. Established infrastructure protects cash up to $5b for Formulas after final port ownership; early growth policy unchanged. Three regression tests; actual recovery and program acquisition remain pending. This can defer Cloud/Hacknet reinvestment until Formulas is obtained; free creation still requires idle player work. No gate count changes.


RC.76 owner-requested UI and program priority corrective candidate: restore normal/starter Cloud target labels; TIX locked is not a pending measurement; pin dashboard header, navigation and attribution with scrollable content; add Cloud sorting, live API fleet limits, exact build Hacknet node/server limits and Home cap versus early target, plus Shell capacity tones. Scheduled auxiliary program purchases respect existing savings; established Formulas acquisition uses the priority path and records attempts. No module filter added, no new spending permission, no change to early growth policy. Live UI evidence RC.75: tabs rendered, time/value axes, RAM details and status labels visible, Shell health/performance/status rendered; Processes filtering accepted by owner on RC.75; reciprocal navigation click, grouping/sorting, real error, negative values and link activation not fully evidenced. Live RC.76 and automatic program acquisition remain pending.


RC.77 corrective candidate: RC.76 live 8/8 acceptance, 95/95 rooted hosts, 25/25 Cloud at 97.38%, SQLInject no longer missing, Formulas only $5b remaining; $184.574m of $184.574m available was earmarked, leaving no managed growth cash. While established enabled Cloud has a known host below 128 GB (or actual API cap if lower), retain 50% of available cash for distant Formulas and release the other half to existing investment limits. At $4b available, or when the fleet reaches this milestone, resume full saving. No change to SQL priority, base reserve, investment authorization or early Home target; maximum configuration is not a mandatory investment goal. Separate Dashboard header/content/footer and a compact last-attempt panel; no raw budget-number overflow. Two new regression tests and extended integration fixture. Live savings/growth and UI layout acceptance pending; no gate closure inferred.


RC.78 owner-requested final chart polish: full-width responsive plot, compact current/min/max/sample-average, signed area/line and zero baseline, 2/5/10-minute session history, selectable Income metric, locked stock/wealth state, separation of scrolling content from fixed chrome. No new gameplay permission, dependency or investment change. Missing samples stay blank and reset clears history. Live layout, RAM and chart interactions require acceptance. RC.77 live growth restart verified; gate 2 remains partial pending sustained allocation/program acquisition. No gate counts changed.
