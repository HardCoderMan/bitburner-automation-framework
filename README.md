# Bitburner Automation Framework (BAF)

**BAF by Soner Taşcı — v1.0.0-rc.73 (release candidate)**

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE) · [Star / Watch / Fork on GitHub](https://github.com/sonertasci/bitburner-automation-framework) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

Independent community software. RC.22 live BN1 acceptance and BN4.1 32 GB bootstrap and seven-host scheduler passed. RC.23 in-game measurements exposed control-plane RAM starvation at 32 GB. RC.24 candidate reserves command RAM, prioritizes root and hacking and defers idle share; verified on 32 GB in RC.25. RC.25 live 32 GB bootstrap/handoff and Scheduler 7/7 passed; 6.45 GB bootstrap RAM measured. RC.26 live terminal status and health report capacity deferrals correctly. RC.27 isolates alias and server-link UI APIs from the common dispatcher; live dispatcher 5.25 GB (previously 10.45 GB), system 7 GB, health 5 GB; RC.28 live idle RAM 15.20 GB used on 32 GB; notes launches verified, contracts still RAM-blocked, and a 10-minute hacking income stall observed. RC.29 introduces a starter-specific cash-first policy and read-only income diagnostics; live RC.29 starter income recovered: $379,741.84 over 120 seconds across seven workers. RC.30 removes local identifiers named window from batch timing calculations to address a suspected 25 GB static DOM RAM charge; actual RAM savings and sustained income remain to be verified; actual 8 GB installation, general manager migration and invalid-config acceptance remain open. Stable certification is not complete. See [closure matrix](Docs/FINAL-CLOSURE.md).

Modular automation for Bitburner 3.x. Target game build: 3.0.2 (5b36fe2). Node tests are not in-game tests. Review [PROJECT-CONTRACT.md](PROJECT-CONTRACT.md), [ROADMAP.md](ROADMAP.md), [TEST-PLAN.md](TEST-PLAN.md), [TEST-RESULTS.md](TEST-RESULTS.md) and [CHANGELOG.md](CHANGELOG.md) before deploying.

[![CI](https://github.com/sonertasci/bitburner-automation-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/sonertasci/bitburner-automation-framework/actions/workflows/ci.yml)

BAF is a JavaScript/Netscript automation framework for the Bitburner programming game. It includes adaptive HWGW batching, cloud server management, coding contract solvers, stock and Hacknet management, a dashboard and a terminal console. Advanced modules are gated by game capabilities and opt-in policies. Not affiliated with the Bitburner developers.

[Installation](Tools/Installer/README.md) · [Releases](https://github.com/sonertasci/bitburner-automation-framework/releases) · [Issues](https://github.com/sonertasci/bitburner-automation-framework/issues) · [Release and discovery guide](Docs/PUBLISHING.md)

## Developer checks

Node.js 22 or newer; no dependencies needed.

```sh
npm run manifest
npm test
```

## Existing installation (recommended beta test)

For standard deployment, use the reviewed `main` branch of `sonertasci/bitburner-automation-framework` after required GitHub Actions and CodeQL checks pass and the pull request is merged. Existing players do not need to run a local release script. Close BAF dashboard, shell and manual jobs/boosters. Preserve the game save before testing. Do not delete `/BAF/State` or journals.

In the game terminal (after the deployment succeeds):

```text
home
baf version
baf health
baf update --check
baf upgrade
baf check
baf version
baf audit
baf health
baf status
baf performance
```

The updater stages and checks the source manifest, journals changes, and attempts to resume the saved managed profile. If update/resume fails, stop and inspect output; do not blindly restart or reset. Use `baf rollback --list`, `baf rollback --check`, then `baf rollback` (confirmation required) when appropriate. Rollback covers framework source changes, not game actions. The old updater can fetch this candidate by commit SHA; it cannot parse beta tags. Installer/updater/rollback tooling is distributed separately from the framework payload; do not assume `baf update` refreshes the tools themselves. See the manifest `tools` section. Only refresh tools from the same reviewed commit after core smoke tests.

## RC.60 integrated update and acceptance

Follow the [RC.60 acceptance checklist](Docs/RC60-ACCEPTANCE.md). Use the exact merged commit after main CI; preserve the active profile and run diagnostics sequentially. RC.42 and older installations must use `baf update --ref REVIEWED_SHA` for the first upgrade. The existing `baf acceptance` report now includes module readiness, capability context, reset coherence and measured static startup RAM. No snapshot closes untested live gates.

## Live acceptance

RC.15 dummy-contract run: 29/30 accepted, one Hamming decoder failure before submission. RC.16 corrects the decoder's padded-block and numeric-domain assumptions; RC.16 live retest accepted all 30 types; the catalog acceptance gate is closed. Actual source rollback from RC.16 to RC.15 and reapply with saved-profile restart also passed. This is not exhaustive correctness or Stable certification.

See [test results](TEST-RESULTS.md) for recorded evidence and [live test tools](Tests/Live/README.md) for the separate dummy-contract acceptance harness. The harness requires a disposable save, explicit confirmation and stopped BAF services. It is not distributed by the runtime updater. A successful snapshot or income window does not certify the complete contract.

## Fresh install

After publication, download installer from the reviewed commit rather than a moving branch. See [Tools/Installer/README.md](Tools/Installer/README.md). On a low-RAM Home, try `baf start --invest --advanced` (RC.47 measured fallback) or `run /Core/Bootstrap/bootstrap.js --invest --advanced` directly if the dispatcher cannot fit. Bootstrap keeps remote income workers during its managed handoff. Do not start a second controller. Full 8 GB clean-profile compatibility is not yet verified.

## Progression controls

`baf start` preserves the stored profile. Spending and live trading remain opt-in (`--invest`, `--live-stock`); `--advanced` enables scheduled programs/backdoors. New `--progression` enables the bounded periodic gang recruitment, Bladeburner recovery, sleeve recovery, Stanek charge and faction join/work tasks, subject to capabilities and RAM. Do not enable these on the initial smoke test. If BAF is already running, `baf stop` then `baf start --progression` explicitly enables this group while preserving other saved flags. This may change in-game membership, work and tasks; use only when desired. Automatic augmentation reset is separately opt-in in beta.5; no automatic BitNode reset is included.

Read-only commands: `baf progression`, `baf infiltration`, `baf darknet --check`, `baf audit`, `baf capabilities`, `baf doctor`. Darknet cache collection and bounded exploration are explicit; see [historical release guidance](Docs/README-RELEASE-HISTORY.md#beta6--darknet-ipvgo-and-capability-diagnostics).

## Scope

`Core/`, `Manager/`, `Booster/`, `Worker/`, `Analyzer/`, `Tools/`, `Tests/`, `Docs/` retain their existing casing and canonical paths. BAF is licensed under the [MIT License](LICENSE), copyright Soner Taşcı. Third-party rights and game assets are not granted by this license.

## Current status (RC.73 candidate)

- **7 complete / 17 partial / 2 open** across the existing 26 work gates. See the [current matrix](Docs/FINAL-CLOSURE.md#current-owner-facing-status--rc73-candidate).
- RC.15–16: actual 30-type contract acceptance and source rollback/reapply; RC.17–19: managed resource ownership, four Booster modes, measured reports and interruption recovery; RC.20–21: UI, Help and fresh resource admission safeguards.
- RC.21 live: seven changed files, saved profile resumed, 8/8 acceptance, 96 rooted hosts, 28 targets, 4,570/6,400 observed cloud processes and 6,397 allocated parent slots. No observed ownership conflict. This does not establish throughput improvement or exercise all opt-in purchase paths.
- Clean 8 GB installation, global RAM/cash arbitration, comparative HWGW/ROI, advanced/unlocked modules, reset and further UI evidence remain open. Infiltration gameplay remains manual. No Stable claim.

For measured income use `baf income 300`; for a read-only modeled target/quota comparison use `run /Manager/Hacking/cloud-batch-manager.js --check --joint-check` (see current manager usage). Low RAM utilization alone is not a throughput failure: batch count is bounded by process quota, timing and RAM. Do not raise the budget solely to fill RAM.

## Planned implementation and acceptance milestones

This is a proposed sequence, not a completion promise or release deadline. Each candidate needs CI/security and appropriate game acceptance before closing a work gate.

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

Gate 17 (Infiltration) requires a scope decision because gameplay has no supported automation API. No automatic reset, new spending permission or unsupported game action is implied by this plan.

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
