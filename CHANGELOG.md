# Changelog

## 1.0.0-beta.1 — integration candidate

Based on 0.12.1-dev (`4720d0784a7f289e49b55393be8ac2eb0f05c777`).

- Weighted HWGW wave quota with deterministic redistribution and hard configured wave cap. Existing worker assignment version changed to 13. Added low-level n00dles fallback with conditional target reservation.
- New explicit progression profile: periodic gang recruitment, Bladeburner recovery, sleeve recovery, Stanek charging and faction progression (non-city invites; existing player work preserved). Existing profiles do not opt in automatically.
- Correct BN6 Bladeburner capability; added read-only Source-File and infiltration reports and console routes.
- Darknet neighbor details and opt-in local cache requests; no automatic authentication/traversal.
- Version consistency, prerelease ref validation, manifest checks, CI, project contract draft, roadmap and deployment/test instructions.
- Existing stock, boosters, contract solvers, IPvGO, corporation and reset preparation retained. Master contract remains incomplete; see ROADMAP.

## 1.0.0-beta.2 — partial candidate
- Dashboard/Shell navigation, signed financial styling, income axes, RAM breakdown, process drilldown and shared module status colors.
- Supervisor launch/error timestamps and periodic eligibility display (not runtime completion).
- Shared cash reserve calculation for Hacknet and augmentation purchases; faction work fallback; Stanek charging order; explicit corporation office care.
- Five new unit tests. No automatic reset or new default spending policy.

## 1.0.0-beta.3 (partial candidate)
- Add opt-in timing-demand quota allocator; preserve default behavior.
- Recheck live stock cash reserve before each purchase.
- Improve IPvGO defensive move scoring.
- Add explicit gang task management and idle sleeve crime modes.
- Add five policy tests; remaining roadmap gaps are not closed.

## 1.0.0-beta.4
- Account for cloud parent and external processes in the batch process allocation; reject invalid quotas and skip infeasible hosts.
- Share immediate reserve and safety-lock checks among cloud, Hacknet (including hash investment), stock, augmentation and home-upgrade purchases.
- Document normal `baf update` without a manual SHA. Add seven resource and spending regression tests.

## 1.0.0-beta.5
- Add prerequisite-aware augmentation offer planning, explicit scheduled purchasing and separate reset authorization.
- Add city-faction policies, reachable reputation targets, supported faction work and optional tracked-work switching; enforce cash reserve on donations.
- Add stock/order-safe reset preparation, same-BitNode resume journal and post-reset callback. Existing profile does not enable the new periodic modules.
- Correct performance diagnostics to reflect cloud process planning and actual parent quotas.
- Add 12 Node regression tests and update the registry-count assertion.

## 1.0.0-beta.6
- Unified module status reasons across terminal, Dashboard and Shell; augmentation status exposes capability/profile/config and stock errors without weakening reset safety.
- Add explicit bounded Darknet exploration for existing sessions and empty-password in-game puzzles, remote worker deployment, confirmed cache results and command RAM reservation.
- Improve IPvGO group connection and threat scoring; block duplicate mutating managers. Seven new regression tests; two existing mocks extended.

## 1.0.0-beta.7
- Added advanced progression management modes for Corporation, Gang, Bladeburner, Sleeve and Stanek; guarded by capability and safety locks.
- Opt-in Corporation scheduling and `automation.advancedManagement` policy, preserving old saved profiles.
- Avoid calling locked limit/stop order API; maintain conservative reset block.
- Added 12 regression tests (261 total), including opt-in, budget, layout and locked-order behavior.

## 1.0.0-beta.8
- Read-only BitNode/Source-File plan includes level targets and daemon visibility/root/hacking checks. No automatic destructive transition.
- Infiltration inventory includes reward, difficulty, clearance count and cash/reputation ranking. No minigame automation.
- Corporation: use v3 `setJobAssignment`; explicit bounded `--product` mode creates one product in an existing profitable division without discontinuing anything.
- Contract Solver v2.2 adds both HammingCodes contracts and BigInt Square Root; read-only inventory reports actual supported/unsupported game type names.
- Existing profiles and defaults preserved. Ten new regression tests. Remaining requirements documented in ROADMAP.

## 1.0.0-beta.9
- Implement last two known contract types, bringing static type coverage to 30. Inventory check never solves or submits; blocked attempts visible. Reject unknown arguments and corrupted ledger; verify ledger persistence before submitting.
- Detect duplicate managed services in health and show details in all three UI surfaces.
- Add nine regression tests, including simulated 8 GB bootstrap and exhaustive small binary matrix oracle. Existing profile unchanged.

## 1.0.0-beta.10
- Bounded rotating Darknet discovery/retry, topology validation and hint reporting.
- Explicit advanced research, warfare/peace, BlackOp readiness, sleeve faction work and non-destructive Stanek fill.
- Ten new simulated regression tests. No new automatic activation; see ROADMAP for remaining gaps.

## 1.0.0-beta.11
- Joint matching of unused cloud targets to available hosts; existing valid assignments preserved.
- Opt-in shared fixed-window spending admission for existing common purchase helper; dedicated port required, off by default.
- Additional process allocation and free RAM diagnostics.
- Eight new automated tests including exhaustive oracle comparisons across 256 small allocation scenarios.

## 1.0.0-rc.1 — acceptance checkpoint
- Consolidated diagnostic with source entry, config, profile, health, update journals, process budget, RAM and contract type coverage checks.
- Health detects duplicate Supervisor processes even if one is unmanaged.
- Full-manifest mocked installation, update, rollback, retry and failure tests; corrected clean install and release gate documentation.
- No profile changes or new automatic game actions. Remaining contractual and live acceptance gaps are listed in ROADMAP.md.

## 1.0.0-rc.2
- Add read-only global target assignment comparison, usable alongside an active batch manager.
- Add version-checked draft release workflow, project site and publishing guide; prevent accidental npm publishing.
- Preserve current runtime behavior and saved profiles. Live acceptance and license remain pending.

## 1.0.0-rc.3
- Fixed-target global quota model with exact discrete allocation and opt-in cold-start use.
- Optional Corporation, Sleeve and Stanek strategy integration; Bladeburner chaos advisory.
- Ecosystem/license review and actual acceptance checklist. No stable-release certification.

## 1.0.0-rc.4
- MIT license and Soner Taşcı author/brand; canonical repository unchanged.
- Community/security policy, contribution templates, CODEOWNERS, CI hardening and publication instructions.
- Read-only joint target/quota coordinate-search diagnostic and measured ROI test protocol. Existing profile and runtime optimization defaults unchanged.

## 1.0.0-rc.5 — controlled joint ROI deployment
- Opt-in cold-start joint target and wave-quota allocation with positive-gain, unique-target, and aggregate process-budget admission. Retains baseline if rejected; no automatic interruption of active managed workers for this optimization. Default policy remains disabled. No claim of measured improvement or full global ROI.

## 1.0.0-rc.6 — resource ROI integration checkpoint
- Integrate the marginal spending planner in ordinary money-mode Hacknet and cap shared spending admission by current surplus. Preserve bootstrap/full-mode and hash-server policy. Cross-module ROI execution is not implemented yet.

## 1.0.0-rc.7 — Darknet recovery checkpoint
- Explicit continuous Darknet service with safety-gate checks, capped backoff and refreshed adjacency before worker launch. Existing default and bounded modes preserved. No new puzzle solvers or automatic startup.

## 1.0.0-rc.8 — advanced strategy increment
- Opt-in unsafe Gang warfare disengagement, Bladeburner Diplomacy and researched Corporation pricing. Existing defaults retained.

## 1.0.0-rc.9 — recovery and work coordination
- Persist supervisor retry backoff, require continuous observed uptime to clear it, and guard cooperating Faction/Bladeburner work where APIs are accessible.

## 1.0.0-rc.10 — reset readiness
- Validate resume profile before preparation and revalidate queued augmentation authorization before reset. Add manual BitNode preflight advisory and regression tests.

## 1.0.0-rc.11 — spending coverage
- Route TOR and darkweb program purchases through shared purchase safeguards with fresh prices and retained per-pass caps.

### Unreleased — updater tool
- Cache-bust mutable main manifest downloads and report version/ref when unchanged.

### Unreleased — periodic recovery
- Persist bounded retry backoff for failed periodic manager launches.

## 1.0.0-rc.12 — consolidated recovery
- Integrate PRs #15–#20: cache mitigation, Darknet scheduling and persistent rotation, worker lifecycle, retry diagnostics and periodic launch backoff.

## 1.0.0-rc.14 — coordinated resource policy
- Strengthen shared spending, stock/cloud quotes and booster RAM admission.

- Add optional bounded live HWGW target rebalancing.

- Add opt-in measured cloud revenue feedback and comparable Hacknet/Cloud investment offers.

- RC.14: coordinated live migration requires fresh matching cloud revenue and observed/model ratio >= 0.5; unstable observations invalidate the sample. Coordinated cloud investment permits one cheapest affordable bootstrap purchase on an empty fleet and rejects revenue from a different RAM inventory. Existing opt-in defaults unchanged; live acceptance and full arbitration remain open.

- RC.14: coordinated hash production investments use observed cash conversion and calibrated Formulas.exe marginal output; unknown models defer production purchases while bootstrap and essential cache remain guarded. Live stock purchases reserve the best fresh affordable productive offer rather than treating forecast returns as guaranteed income. Paper trading and exits unchanged. Full transactional arbitration and live acceptance remain open.

- RC.14: shared synchronous spending admission preserves the best fresh productive offer for non-ROI purchases, revalidates productive bids against the final quote and current competing offers, and retains optional shared port budget. All callers of the shared helper benefit when coordinated ROI is enabled. This is not a transaction across unrelated scripts, corporate funds or global RAM; those remain outside this policy. Existing defaults unchanged.

- RC.14: optional `resources.coordinatedRam` lets Supervisor reclaim only tagged opportunistic BAF home-share workers when an eligible manager can actually fit after reclamation; fresh RAM is checked before launch. Default off; no manual job, booster or HWGW interruption. Full network-wide RAM arbitration and live validation remain open.

## 1.0.0-rc.15 — integrated acceptance candidate
- Consolidates scheduler, cloud HWGW and booster admission/lifecycle; staged worker deployment, process protocol checks, verified booster recovery writes and guarded maintenance.
- Adds bounded Darknet home-neighbor retry ledger, IPvGO capture-risk heuristic, Stock quote friction/risk checks and paper-state validation.
- Strengthens faction/backdoor/reset safety, advanced manager spending/decision guards, Stanek charging checks, recovery PID tracking and acceptance metrics.
- Preserves existing profiles and authorization defaults. No newly enabled automated destructive transitions, no new trading permission, no Stable certification.
- Pre-packaging integrated CI: 433/433 tests passed. Final version packaging and security checks require separate verification. See Docs/FINAL-CLOSURE.md for remaining scope and live acceptance.

## 1.0.0-rc.16 — contract acceptance hotfix
- Fix Hamming decoding of full power-of-two blocks with leading zero data padding and the game-generated Number domain up to 2**57; compact encoder also handles this domain. Preserve single-error correction and double-error rejection. Add three regression tests. Live revalidation pending.
- Validate complete legacy recovery snapshots and local script availability before stopping the managed system. Stop batch parents before remaining workers. No new recovery authorization or automatic reset.

## 1.0.0-rc.17 — resource and HWGW acceptance candidate
- Reserve adaptive XP targets away from scheduler and observed income targets; revalidate after staging and protect the n00dles fallback.
- Share replacement RAM accounting across Scheduler, Cloud and REP; voluntary live migration must still be at an idle wave boundary after staging.
- Preflight booster recovery plans and reject malformed spending constraints before purchase admission.
- Extend `baf performance` with sampled network ownership, target conflict, RAM and cloud process-budget validation.
- Pre-packaging CI: 457/457 tests passed; exact final head CI and security checks required. Existing settings, permissions and scope unchanged. Live resource and booster acceptance and remaining functional arbitration are not closed.

- Next UI candidate: replace fixed Shell output height with viewport flex layout, scope focus styling to BAF, provide detailed read-only help and developer About/attribution in both UI pages. No new automation permissions.

- About includes a creator-supplied photo-derived ASCII portrait, without committing the source image or loading an external image.

## 1.0.0-rc.18 — UI acceptance candidate
- Includes responsive Shell, scoped keyboard focus, detailed read-only help, About and ASCII creator portrait. Dashboard module table adds bounded session-local observations of explicit ERROR logs from running and recently finished home modules (15-second sampling). Terminal-only ERROR messages are mirrored into local script logs. Does not promise capture of arbitrary game exceptions, overwritten logs or previous sessions. Negative finance styling tested. No new automation permissions or defaults. Final CI/security and live UI verification required.

- Replace the rejected ASCII portrait with a direct photo conversion and explicit monospaced, non-ligature rendering. Preview checked outside the game; in-game visual acceptance pending.

- RC.18 final candidate: omit unapproved ASCII artwork; retain the creator biography and links in About. Artwork deferred, not approved.

## 1.0.0-rc.19 — Booster acceptance candidate
- Record observed XP and REP benefit; report cleanup status truthfully. Managed same-reset-epoch orphan recovery uses bounded --restore attempts and refuses ambiguous/legacy sessions. No new spending or reset permissions. Live validation required.

## 1.0.0-rc.20 — UI acceptance fixes
- Cloud summary severity is explicit; zero failed deployments are informational. Ignore the exact historical false-positive summary in Dashboard runtime errors, not genuine positive failure counts. Structured Shell Help uses distinct command, description, parameter and example colors with default flags. No new allowed commands or automation policy. Live validation pending.

- Unreleased: simplify Shell Help headings to command names and omit the decorative dash preceding parameter labels; retain color, indentation, descriptions, defaults, examples and existing read-only command admission.

## 1.0.0-rc.21 — Resource admission safeguards
- Revalidate Hacknet and cloud purchase quotes after ROI publication; refuse changed quotes and full Booster sessions. Validate Share RAM ownership accounting and identity before reclamation. Include simplified Shell Help labels and RC.20 live evidence. No policy default changes.

## 1.0.0-rc.22 — config recovery candidate
- Prevent Supervisor termination on malformed configuration: pause new launches and retry strict validation, without overwriting user settings. Three regression tests added; CI and live validation pending.
- Document RC.21 direct repair and joint ROI activation. Source divergence cause remains unknown; no default policy change.

## 1.0.0-rc.23 — low-RAM Supervisor candidate
- Remove accidental `attempt` and `share` identifier collisions from Supervisor call paths and avoid manual IPvGO board probe during automatic module admission. Full diagnostics retain the probe. No RAM override or authorization changes.
- Three regression tests; live RAM and managed handoff pending.


RC.60 recovery hardening: retain pending schedule checkpoints on persistence failure, pause new admissions without stopping existing workers, report active admission failure in acceptance, re-sample handoff RAM after awaited operations and reject invalid RAM usage. No new permissions; live fault injection and actual 8 GB acceptance remain pending.

## 1.0.0-rc.61 — remote resource admission

- RC.61: reject duplicate starter process identities and invalid worker RAM quotes in remote placement; re-sample capacity and ownership before each reclaim and after the final mutation; multiple active contract brokers fail closed even without a lease record. No general remote-manager migration, cross-process atomicity, new permissions or live acceptance claimed. Existing gate counts unchanged.
- Four regression cases for stale/invalid capacity, invalid ownership accounting and duplicate broker owners.

## 1.0.0-rc.62 — economy admission

- RC.62: apply the current productive reserve only once at stock purchase admission; compare competing productive offers against shared surplus instead of the requesting manager's private budget, while enforcing its actual fraction and reserve; reject temporally inconsistent published offers. Existing coordinated ROI opt-in unchanged. Published competitor quotes remain estimates with bounded freshness, not atomic commitments; live comparative ROI, global allocation and stock profitability remain pending. Gate counts unchanged.
- Four regression cases for cash reserve, competing offers, freshness and caller fraction.

## 1.0.0-rc.63 — HWGW budget and feedback

- RC.63: account for retained unassigned large-host starter workers inside the cloud process budget, using actual assigned quotas; preserve eligible starters only if remaining slots allow, otherwise retire via existing staged replacement. Read-only plans count these workers. Coordinated live migration requires exact current fleet/owner feedback and matching assignment signature, including after staged copies. Reject duplicate host/PID records and invalid worker thread counts. No new default policy or measured performance claim; actual HWGW throughput and full resource coordination remain pending. Gate counts unchanged.
- Three regression tests for retained starter accounting, migration identity and worker ownership.

## 1.0.0-rc.64 — Darknet recovery

- RC.64: checkpoint home-neighbor visit observations even on traversal failure; retry pending checkpoints before further passes in the same manager invocation. Recheck cancellation after server details and before child launch. Verify child termination after interruption, record deferred visits and end the pass if cleanup cannot be verified. Existing sessions and empty-password game puzzles only; no additional puzzle models, complete tree cleanup, persistence across a failed write plus process exit, or live acceptance claimed. Existing opt-in and gate counts unchanged.
- Four regression tests for checkpoint failure, traversal error, cancellation and unverified cleanup.

## 1.0.0-rc.65 — IPvGO tactical risk

- RC.65: IPvGO scores the worst immediate shared-liberty capture threat across friendly chains, penalizes newly exposed losses, avoids nonpositive-scoring legal moves (apply stops; play/cycle uses existing pass policy), and rejects unsafe aggregate result counters. This remains a bounded tactical heuristic, not a full Go solver or measured win-rate improvement. No automatic scheduling or permission changes; live comparative acceptance remains pending. Gate counts unchanged.
- Four regression tests for shared liberties, low-value moves, positive openings and result overflow.

## 1.0.0-rc.66 — Stock capital admission

- RC.66: recompute stock purchase budget from fresh current cash, position values, reserve and concentration limits for each buy. Reject malformed or short-containing portfolios and nonfinite exposure; reduce an oversized purchase using bounded actual execution-quote search and recheck its cost. Existing forecast and friction guards, live opt-in, locked/open-order and long-only policy retained. No new trading permission or live profitability claim; actual game acceptance remains pending. Gate counts unchanged.
- Three regression tests for fresh portfolio budget, malformed exposure and execution quote sizing.

## 1.0.0-rc.67 — progression coordination

- RC.67: revalidate Faction invitations and city membership before each join; reject unknown or externally changed player work, and prefer affordable reputation targets over unaffordable existing managed work only when auto-switch is already allowed. Respect maintenance and existing safety locks. Refresh exact Augmentation membership, price, reputation, prerequisites and ownership before buying, retaining existing NeuroFlux and Red Pill restrictions. Existing opt-in and reset permissions unchanged. Live progression, purchase and reset acceptance remain pending. Gate counts unchanged.
- Three regression tests for fresh augmentation offers, work transitions and reachable faction targets.

## 1.0.0-rc.68 — corporation and gang development

- RC.68: verify current corporate profitability for office/factory expansion and product development; reject invalid accounting, stale staffing plans and changed product inventory. Gang development pauses during active/unknown warfare, excludes territory members from ascension/equipment, refreshes ascension eligibility and exact equipment quotes, rejects invalid equipment multipliers. Conservative development policy only; no new permissions, explicit warfare policy changes or quantified profitability claim. Live corporation/gang strategy comparison remains pending. Gate counts unchanged.
- Five regression cases for accounting, profitability, staffing, warfare and ascension.

## 1.0.0-rc.69 — advanced action admission

- RC.69: preserve existing Bladeburner operations even during low stamina, reject unknown current actions and impossible BlackOp health/stamina, and refresh productive action eligibility before launch. Sleeve purchases and idle assignments require current health/synchronization, unchanged purchase quotes and verified faction/crime assignment. Stanek rejects malformed definitions and ambiguous charge coordinates, rechecking permission before each charge. No new default permissions or layout deletion; live acceptance and comparative strategy performance remain pending. Gate counts unchanged.
- Four regression cases for action preservation, BlackOp bounds, sleeve assignment and Stanek identity; legacy sleeve fixtures updated.

## 1.0.0-rc.70 — BitNode and Infiltration advice

- RC.70: validate complete Source-File inventory before unlock advice, reject contradictory entries and invalid daemon root/skill observations. Infiltration rejects malformed or duplicate locations and invalid ranking rows, adds non-dominated alternatives by difficulty, clearance count and requested total reward. Both remain read-only advisory; no BitNode reset, infiltration minigame execution or automatic reward collection is enabled. No measured success probability or runtime acceptance claim. Gate counts unchanged; Infiltration gameplay remains open pending supported API or explicit scope decision.
- Five regression tests for Source-File inventory, daemon checks, location validation, ranking and tradeoffs.

## 1.0.0-rc.71 — runtime and UI coherence

- RC.71: Dashboard and Shell health use the same maintenance pause classification as terminal health and display verified Supervisor income/admission status. Reject contradictory runtime telemetry and invalid income samples; neutral unknown/measuring and warning recovery states remain distinct. Retain a newer checkpoint staged during asynchronous persistence. Four regression tests. Existing read-only Shell permissions unchanged; live UI clicks, actual interruption and throughput acceptance still pending. Gate counts unchanged.

## 1.0.0-rc.72 — Bootstrap handoff

- RC.72: validate fresh phase replacement RAM across Bootstrap and sequential advice/investment helpers; reject impossible self RAM, missing scripts and stale free capacity. Scheduler validates worker PID/thread identity and confirms termination before replacement. If an adopted single bootstrap worker's managed launch returns failure, attempt to restore its exact protocol at no more than its original threads, only while the host and original target remain eligible. This is best-effort, not atomic recovery; failed or unsafe restoration remains reported for subsequent inspection. No permission/profile changes. Actual clean 8 GB RAM and handoff acceptance remain pending on a separate save. Four regression tests; gate counts unchanged.

## 1.0.0-rc.73 — architecture and closure audit

- RC.73: add CI architecture regression checks for released file checksums, package-local static imports, route overrides, registered capabilities, default permissions and closure ledger consistency. See the [architecture and closure audit](Docs/RC73-CLOSURE-AUDIT.md) for remaining implementation and live-evidence blockers. No feature scope or gate counts changed. Stable remains blocked.

## 1.0.0-rc.74 — integrated acceptance candidate

- Freeze planned feature work and consolidate previously merged changes for one immutable-SHA update.
- Current acceptance runbook, baseline and post-update checks, separate clean-save/unlocked API scenarios, evidence-driven closure. Correct stale README deployment guidance.
- No new gameplay changes, default permissions or gate closures. Stable remains blocked pending evidence and remaining implementation/scope decisions.

## 1.0.0-rc.75 — corrective Cloud recovery and program priority

- RC.75 corrective candidate: RC.74 live update and saved-profile restart passed; 51/51 entry points, coherent 8/8 snapshot, BN4 128 GB Home, income window $1.858m/120s vs RC.42 $1.594m/120s. Fifteen Cloud hosts remained empty after restart (10 unique normal assignments; old starters removed by updater). Recover empty normal-mode hosts with Scheduler-domain starter protocol under process ceiling and verified ownership, without changing batch target exclusivity. Established infrastructure protects cash up to $5b for Formulas after final port ownership; early growth policy unchanged. Three regression tests; actual recovery and program acquisition remain pending. This can defer Cloud/Hacknet reinvestment until Formulas is obtained; free creation still requires idle player work. No gate count changes.

## 1.0.0-rc.76 — UI capacity and program priority corrections

- RC.76 owner-requested UI and program priority corrective candidate: restore normal/starter Cloud target labels; TIX locked is not a pending measurement; pin dashboard header, navigation and attribution with scrollable content; add Cloud sorting, live API fleet limits, exact build Hacknet node/server limits and Home cap versus early target, plus Shell capacity tones. Scheduled auxiliary program purchases respect existing savings; established Formulas acquisition uses the priority path and records attempts. No module filter added, no new spending permission, no change to early growth policy. Live UI evidence RC.75: tabs rendered, time/value axes, RAM details and status labels visible, Shell health/performance/status rendered; Processes filtering accepted by owner on RC.75; reciprocal navigation click, grouping/sorting, real error, negative values and link activation not fully evidenced. Live RC.76 and automatic program acquisition remain pending.

## 1.0.0-rc.77 — correct investment starvation and Overview layout

- RC.77 corrective candidate: RC.76 live 8/8 acceptance, 95/95 rooted hosts, 25/25 Cloud at 97.38%, SQLInject no longer missing, Formulas only $5b remaining; $184.574m of $184.574m available was earmarked, leaving no managed growth cash. While established enabled Cloud has a known host below 128 GB (or actual API cap if lower), retain 50% of available cash for distant Formulas and release the other half to existing investment limits. At $4b available, or when the fleet reaches this milestone, resume full saving. No change to SQL priority, base reserve, investment authorization or early Home target; maximum configuration is not a mandatory investment goal. Separate Dashboard header/content/footer and a compact last-attempt panel; no raw budget-number overflow. Two new regression tests and extended integration fixture. Live savings/growth and UI layout acceptance pending; no gate closure inferred.

## 1.0.0-rc.78 — Dashboard chart and spacing polish

- RC.78 owner-requested final chart polish: full-width responsive plot, compact current/min/max/sample-average, signed area/line and zero baseline, 2/5/10-minute session history, selectable Income metric, locked stock/wealth state, separation of scrolling content from fixed chrome. No new gameplay permission, dependency or investment change. Missing samples stay blank and reset clears history. Live layout, RAM and chart interactions require acceptance. RC.77 live growth restart verified; gate 2 remains partial pending sustained allocation/program acquisition. No gate counts changed.

## RC.79
- Central read-only selected-process log viewer with PID/host/script search, severity/text filters and bounded recent process logs; individual process drilldown. Cloud and Hacknet successful purchase/upgrade histories, per-writer reset-scoped journals, bounded retention, best-effort recording after each pass. No new spending or reset permission. Actual game RAM/rendering and journal persistence pending.

### RC.79 updater maintenance fix (separate tool)
- Accept PID-bound, fresh optional-service WAITING RAM on resumed Supervisor; preserve hard failure for missing hacking, unexplained missing eligible services or duplicates. Explicitly report source commit and backup before service verification. Runtime manifest files/version unchanged; tool checksum updated. Existing installations require separate verified tool refresh.

## RC.80
- Recognize valid Bootstrap phases and remote workers in terminal health/status; do not flag missing managed Supervisor as an error during normal early startup. Report paused/conflict/starting/orphan states without claiming income. No new permissions or worker scheduling changes.

## RC.81
- Small Home (<=16 GB) stop/preview routes through guarded Bootstrap-only helper; producer first, tagged workers only, re-scan, lock and conflict refusal. Exact read-only preview/status does not interrupt Bootstrap. Normal managed stop above 16 GB unchanged. Actual RAM/live acceptance pending.

## 1.0.0-rc.82 — Supervisor Watchdog
- Independent managed Home watchdog, admitted only from 64 GB and within ordinary RAM reserve; no saved-profile changes.
- Recover only a previously observed exact managed Supervisor; bounded retries, lifecycle and reset/booster guards, and watcher-first managed stop/update ordering. No process kills from Watchdog itself.
- Read-only health presence and focused Node policy tests. Actual game RAM, fault recovery and lifecycle isolation not certified; gate counts unchanged.

## 1.0.0-rc.83 — Augmentation policy admission
- Require a unique exact managed Supervisor for automatic purchase and reset; verify controller continuity before reset commit and throughout purchase passes.
- Recheck current purchase limits, fresh policy, available cash and protected program savings; verify the owned/queued augmentation multiset after successful API purchase, including repeated NeuroFlux.
- Read-only config/profile/controller authorization and reset threshold diagnostics; record prior BN4 manual reset/resume acceptance without claiming automatic reset or purchase acceptance. No default permission changes or gate count changes.

## 1.0.0-rc.84 — Remote RAM and worker recovery
- Fail closed on malformed or mixed Contract Broker identities even without an active reservation.
- Do not reclaim starter capacity on hosts with unknown worker protocol; recheck exact remaining process identities before Scheduler replacement.
- Bounded best-effort restoration of one original Scheduler or Bootstrap worker after rejected/throwing replacement, subject to live RAM, target and policy. No unrelated process eviction or new permissions.
- Focused Node regression tests. Live contention and recovery tests pending; no gate count change.

## 1.0.0-rc.85 — Shared spending window integrity
- Preserve new cash windows' opening surplus and duration; shortened policy cannot reset charges early, and reduced fractions constrain aggregate allowance.
- Reject invalid port and reset epoch data and filter malformed published ROI estimates. Legacy ledger remains readable; original historical policy cannot be reconstructed.
- Focused regression tests, no default config/permission change. Live coordinated spending and ROI evidence remain pending; gate counts unchanged.

## 1.0.0-rc.86 — HWGW partial-wave recovery
- Retain and drain every launched child PID after incomplete HWGW or paired preparation, including cancellation failure or exception.
- Wait for surviving same-host/same-target children after parent restart; never kill unknown old children.
- Validate timing, delay and thread quotes. Existing worker protocol, gap and default policy unchanged; focused Node tests, live fault and throughput evidence pending.

## 1.0.0-rc.87 — Darknet pass recovery
- Bound automatic cache attempts to 16 per local exploration pass, rotate through the observed list and recheck cancellation before network probing.
- Pause safely if the permission gate changes during a checkpoint; retain unverified direct child PID in the running manager and defer further exploration until exit is confirmed.
- Existing explicit manual collection and supported empty-password/session-only puzzle behavior unchanged. No new permissions or credentials stored; whole-network/restart recovery and live validation pending.

## 1.0.0-rc.88 — IPvGO turn verification
- Validate complete board/mask and refresh both before mutation; reject maintenance, duplicate manager and safety locks.
- Verify reset board size, legality data and current player, and verify returned move/pass/gameOver response before counting a completed turn. Stop on ambiguity.
- Existing tactical strategy and explicit opt-in preserved. API response shape based on public upstream Go documentation (dev); pinned runtime verification and comparative win rate remain pending.

## 1.0.0-rc.89 — Stock execution verification
- Verify live long share delta and unchanged short exposure after each API acknowledgement; reject ambiguous results and stop the current trading session.
- Recheck position and safety gates before live actions; validate symbol inventory, configuration and liquidation results. Explicit confirmed liquidation retains its augmentation-lock exception.
- Four focused Node tests, existing live opt-in unchanged; no persistent halt across Supervisor restarts, live profit or order-interaction certification.

## 1.0.0-rc.90 — Faction verification and architecture documentation
- Verify faction join membership and started work before logging or tracking; stop a pass on contradictory results, recheck scheduled join policy, and verify donation reputation increase.
- Recheck backdoor admission after terminal travel and before installation; preserve external terminal changes.
- README: Why I built BAF, Mermaid logical architecture and explicit technical trade-offs; reconcile stale opening status with recorded acceptance.
- Existing permissions unchanged. New Node regressions, live Singularity acceptance pending; no gate closures.

## 1.0.0-rc.91 — Corporation mutation admission
- Recheck maintenance, capability and safety gates before corporation spending, staffing, sales settings and research; verify hire and exact job allocation outcomes.
- Refresh product eligibility before investment. Preserve company-only budget, existing strategy permission and no product discontinuation.
- Focused regression tests; live corporation API, pricing and profitability acceptance pending.

## 1.0.0-rc.92 — Gang mutation verification
- Verify recruitment roster, equipment inventory and ascension multipliers; reject ambiguous task and warfare results.
- Refresh mutation admission and reserve each attempted equipment purchase against the pass budget; existing thresholds and permissions unchanged.
- Focused regressions; live unlocked API and comparative performance remain pending.

## 1.0.0-rc.93 — Income history and signed short-interval cash rates
- Retain up to six hours of session observations, with 2/5/10/30-minute and 1/3/6-hour windows, previous/next navigation and live return.
- Add adjacent-sample net cash rate to show brief spending that rolling averages can obscure. Preserve negative/positive extrema and gaps in compressed long plots.
- Dashboard-only session collection; no backfill, offline collection or persistence across close/reset. Existing acceptance scope retained; new live UI check pending.

## 1.0.0-rc.94 — Persistent income checkpoints
- Retain six-hour Dashboard observations in compact reset-scoped Home state; restore on reopen and mark session gaps.
- Checkpoint every 30 seconds and on graceful close/Shell navigation; expose blocked/pending state, do not overwrite invalid checkpoint data. Forced stops may lose recent observations.
- No always-on collector or offline backfill; live restore, storage and RAM tests remain pending.

## 1.0.0-rc.95 — Bladeburner action verification
- Recheck current action identity, player-work admission and maintenance before actions and skill upgrades; refresh BlackOp and productive readiness before launch.
- Verify actual action identity and skill level increase; stop the pass on contradictory results. No automatic BlackOps or changes to existing opt-in thresholds.
- Regression tests; actual unlocked API and comparative performance remain pending.

## 1.0.0-rc.96 — Sleeve mutation and purchase verification
- Recheck mutation gates across recovery, idle faction/crime assignments and augmentation purchasing; stop remaining work on unverified recovery or crime outcomes.
- Verify exact installed augmentation inventory changes and conservatively charge each attempted purchase against the pass budget. Existing strategy and permissions unchanged.
- Regression tests; target 3.0.2 API/RAM and live acceptance pending.

## 1.0.0-rc.97 — Stanek layout verification
- Verify exact observed fragment identity after placement, preserve existing fragments and recheck layout/geometry and maintenance before mutation. No removals or new authorization.
- Record owner requirement for bounded persistent history across every historical chart; consolidated telemetry implementation and live acceptance pending.

## 1.0.0-rc.98 — BitNode progression preflight
- Verify stable reset epoch and Source-File inventory across the report; expose Home automation/maintenance/safety blockers when daemon prerequisites pass.
- Preserve read-only progression and manual transition policy; remote workers, stock orders and actual completion route require manual verification. No reset authorization or automatic transition added.
- Regression tests; live progression acceptance pending.

## 1.0.0-rc.99 — Central historical telemetry
- Managed Home collector samples income every 5s, checkpoints every 30s, keeps six hours; optional RAM-admitted service with single writer and exact supervisor ownership.
- Dashboard reads existing compatible checkpoint; Overview and Income share history/navigation and a global extrema-preserving rendering cap. Explicit collector/stale status; no fabricated offline data.
- No low-RAM bootstrap change or new spending permission. Live RAM, long-session and reopen acceptance pending.

## 1.0.0-rc.100 — Integrated update candidate
- Separate central telemetry checkpoint status, Supervisor identity, sample age/count and measured script RAM in acceptance report; original eight snapshot checks retained.
- Deterministic collector lifecycle regression and owner-facing reviewed-SHA update/acceptance runbook. No change to spending/reset policy or Stable gate count.
- Live update, new watchdog/telemetry behavior, unlocked advanced actions and comparative acceptance remain pending.

## 1.0.0-rc.101 — Resource gates 1/3: remote reclaim recovery
- Record verified starter removal; restore one exact prior starter within the same live lease if capacity, target and permission remain valid. No partial-thread or arbitrary restoration.
- Verify remote child identity before cancellation; surviving contract jobs block Scheduler admission even after lease expiry or broker loss. Ambiguous cases defer to normal recovery.
- General migration/arbitration and targeted game contention acceptance remain pending. No new spending permissions or automatic deployment.

## 1.0.0-rc.102 — Gate 2: unblock productive growth and program progression
- Prioritize DarkscapeNavigator after ports and before distant Formulas; fresh purchase quotes, 25% distant savings / near-target protection, rejected target cannot reserve all cash. Existing port priority retained.
- Managed Home RAM grows toward 256 GB and beyond only on observed need, with existing authorized profile, actual API quotes and current program reserve.
- Dashboard last recorded investment-pass budget, actions, spend, quote (when observed), reason and time. Live purchasing, long-term savings/ROI and broad economy arbitration remain pending.

## 1.0.0-rc.103 — Resource admission visibility and share ownership
- Observe buyer, burst and fallback queues separately from RAM admission in Dashboard, Shell and status, without consuming due intervals or changing launch order.
- Verify exact share worker identity and exit before replacement or reclaim; reject duplicate/invalid identities. Existing permissions unchanged.
- Live contention and broader placement/arbitration remain pending. No automatic game update.

## 1.0.0-rc.104 — Discrete investment admission
- For ordinary managed Cloud and money-node Hacknet passes, allow one cheapest otherwise-qualified action if none fits the fractional budget, up to half of unearmarked cash. Preserve all protected program cash and existing utilization/ROI checks; no new purchase permissions.
- Record candidate price and distinguish ROI/utilization/capacity rejection from budget rejection. Hash and coordinated ROI paths are not relaxed.
- Live purchase and comparative opportunity-cost evidence remain pending.

## 1.0.0-rc.105 — Shared remote worker admission
- Use the same contract lease and surviving child fence in Scheduler, REP and XP host admission; no global eviction or new permission.
- Reject ambiguous multiple starter identities for reclaim; recheck remote contract capacity and absence of another child just before dispatch.
- REP resize verifies exact worker identity/exit; XP avoids exact duplicate invocation. Live contention and broader manager migration remain pending.

## 1.0.0-rc.106 — Allowlisted remote module placement
- Home-first Faction Advice fallback only if its Home broker costs less than primary and fits the reserve; opportunistic read-only remote computation on rooted non-Cloud free RAM, no worker reclaim. State remains Home-only; no fallback alert or mutation.
- Share the existing remote lease across both exact broker identities; surviving advice or contract workers fence cooperating consumers. System/updater recognize the new paths. Actual game RAM and fallback acceptance pending.

## 1.0.0-rc.107 — Placement feasibility and acceptance diagnostics
- Inventory every registered module's explicit current placement policy, runtime script RAM quotes, potential Home savings and eligible free remote host counts in performance report. No automatic eviction or new placement permissions.
- Distinguish no RAM advantage, unavailable quote, Home fit, busy broker and unavailable free host. Recognize remote advice broker in acceptance, and check epoch after telemetry sampling. Live execution remains separate.

## 1.0.0-rc.108 — Shared program cash protection
- Scheduled augmentation purchases join the existing ordinary managed buyer queue, preserving due intervals and existing authorizations.
- Live stock sizing and execution protect current managed program savings alongside the trading cash floor. Unknown reserve state defers buys; paper mode and sales unchanged. No changes to shared-port or coordinated ROI opt-in defaults.
- Live trading/augmentation and comparative opportunity-cost validation remain pending.

## 1.0.0-rc.109 — Shared cash window rejection integrity
- Preserve tightened aggregate ceiling and extended window duration on denied requests without charging the rejected amount. Freeze remaining allowance if charges already exceed the new ceiling.
- Preserve dedicated-port opt-in and existing mixed-queue rejection. FIFO port cannot guarantee original relative position of the BAF record in a mixed queue; foreign entries are never cleared. Live shared-port acceptance pending.

## 1.0.0-rc.110 — Narrow routine manager entrypoints
- Split Corporation routine maintenance/check and Sleeve recovery/check from full advanced API graphs. Share policy implementation rather than duplicate it; preserve full manager exports and commands for advanced modes.
- Supervisor quotes selected entry, checks logical manager identity across variants, and existing safety gates remain required. CLI, system lifecycle, updater source, health, module status and acceptance recognize variants.
- Performance reports full and routine script RAM. Actual in-game savings and unlocked API tests remain pending; no new permissions or gate count change.

## 1.0.0-rc.111 — Narrow Gang and Bladeburner entrypoints
- Routine Gang recruitment/check and Bladeburner recovery/check route to narrower scripts, retaining shared policy and full manager exports. Existing advanced modes, permissions and logical identity unchanged.
- Performance/acceptance use the existing variant inventory. Actual RAM savings and unlocked game API acceptance pending.

## 1.0.0-rc.112 — Stock interruption recovery
- Persist one reset-scoped, verified live order intent before every buy/sell, including liquidation. Recheck admission, position, orders and buy quote/cash after writing; retain pending state on ambiguous execution or interruption. Never replay automatically.
- Explicit token acknowledgement requires live confirmation and accessible order book, submits no order and exits. Paper mode unchanged. Locked live acceptance remains pending.

## 1.0.0-rc.113 — Interrupted pass and maintenance recovery
- Persist a bounded Darknet pass and exact direct-child launch intent before mutation. After interruption, defer until the original deadline and verified absence of the intended child; inaccessible inventory fails closed. No new puzzle solver, permissions or remote eviction.
- Watchdog disarms on sampled maintenance/locks even if the Supervisor has not exited yet. Re-arm only after a fresh unblocked observation. Live acceptance pending.

## 1.0.0-rc.114 — Shared contract admission
- Prefer the Home solver when it fits; serialize Home and remote solver launches and share their periodic cadence. Remote broker is eligible only with the existing enabled primary profile, smaller RAM quote and insufficient Home capacity for primary. No new remote eviction or contract answer logic. Live contention acceptance pending.

## 1.0.0-rc.115 — Advanced cash coordination
- Serialize Gang development and Sleeve management with ordinary managed player-cash buyers, without queuing routine recruitment or recovery.
- Reuse the Stock Manager program-savings cash floor for Gang equipment and Sleeve augmentation purchases. Invalid profile or reserve observations defer spending. No new permissions or default changes; live unlocked acceptance pending.

## 1.0.0-rc.116 — Remote ownership coordination
- Require a single matching remote broker and a single exact managed Supervisor for Contract and Faction Advice worker execution. Faction Advice defers during stop/restart/restore; the Contract Broker verifies its own process identity and stages the shared ownership helper. Live resource contention remains pending.

## 1.0.0-rc.117 — Verified fleet replacement
- Revalidate exact cloud worker identity and current permission before each stop; require observed PID exit and empty managed process inventory on replacement hosts before authorizing new deployment. Partial stop fails closed without evicting unrelated jobs. Live HWGW acceptance pending.

## 1.0.0-rc.118 — Validated HWGW preparation
- Reject inconsistent target/RAM observations and invalid preparation thread estimates; yield before retry. Preserve partial grow/weaken drain before subsequent preparation. Live Formulas-mode performance and fault recovery acceptance pending.

## 1.0.0-rc.119 — Deterministic Darknet game puzzles
- Add six deterministic model branches alongside empty-password support, validated against Bitburner v3.0.2 game generator source. Validate exact hint/data, output length and format; cap factorization; defer ambiguous or unsupported inputs. No brute force or credential persistence. Live game acceptance pending.
- Reference: https://github.com/bitburner-official/bitburner-src/blob/v3.0.2/src/DarkNet/controllers/ServerGenerator.ts

## 1.0.0-rc.120 — Additional bounded Darknet models
- Add MathML exact integer expressions via a bounded arithmetic parser, never execute clue text; reject non-exact arithmetic and injected text. Add deterministic OrdoXenos game clue decoding with strict mask/length/format validation. Correct BellaCuore zero to `nulla` per v3.0.2 generator. Whole-network and actual game acceptance pending.

## 1.0.0-rc.121 — Dynamic Darknet local discovery
- Re-probe before each bounded neighbor selection; do not attempt the same local host twice in a pass. Descendants carry original pass owner PID in addition to immediate parent; stop new work when either exits. Preserve the direct-child journal protocol. No global graph deduplication claim; live topology and recovery acceptance pending.

## 1.0.0-rc.122 — Distributed local Darknet visit inventory
- Reuse the Home visit ledger policy on remote explorer hosts, with bounded reset-scoped host-local snapshots. Verify exclusive local ownership and write-ahead attempt cooldowns; preserve previous snapshot on conflict. No credentials or cache names stored, no global graph coordination claim. Actual remote RAM and live recovery acceptance pending.

## 1.0.0-rc.123 — Managed Darknet pass graph
- Share a bounded set of attempted hosts along the sequential DFS, merge verified child results before entering another branch, and defer when results cannot be recovered. Extend the durable direct-child journal while retaining old record compatibility. No shared port allocation or credential storage. Live graph exchange, worker RAM and network recovery remain pending.

## 1.0.0-rc.124 — Darknet capacity admission and IPvGO territory preservation
- Managed graph exploration checks live free RAM and staged script RAM before dispatch; blocked RAM is already counted in used RAM (v3.0.2 ramblock source). No automatic RAM reallocation or unrelated process eviction. IPvGO avoids filling small enclosed healthy friendly pockets except for capture/rescue. Actual RAM reduction and live win-rate improvement are unverified.

## 1.0.0-rc.125 — IPvGO bounded tactical reply ranking
- Simulate local White replies at liberties of vulnerable Black groups for the top 12 legal Black candidates; account for capture, newly exposed groups and possible recapture conservatively. Actual legal moves remain API-owned and hypothetical ko is unknown. Comparative game outcomes remain pending.

## 1.0.0-rc.126 — IPvGO comparison and verified paper checkpoints
- Add explicit baseline/reply cycle choice and observed selection timing; reply remains default. Game counters may include a pre-existing board; compare fresh matched sessions only. Validate simulated stock state and exact previous-file identity before checkpoint, verify write, and stop on conflict. No new live stock authorization; game acceptance pending.

## 1.0.0-rc.127 — Stock executable-order risk ranking
- Rank affordable order plans by risk-adjusted estimated edge after fees and spread, then re-plan each selected symbol using current portfolio capacity. Reject nonfinite quotes. Track accumulated paper buy commissions; legacy positions use a one-fee estimate when history is unavailable. No changes to live authorization. Live portfolio performance remains unverified.

## 1.0.0-rc.128 — Faction and augmentation admission
- Exclude unreachable prerequisite chains from augmentation priority using iterative reachability rather than recursive path expansion. This does not promise total-chain affordability after price inflation. Refresh faction city policy, membership and work-switch permission, excluding competing faction managers. Automatic augmentation purchase rejects unknown protected cash and active safety locks. No authorization changes; live Singularity acceptance remains pending.

## 1.0.0-rc.129 — Advanced module verification batch
- Refresh Corporation office snapshot before party budgeting. Stop Gang on inconsistent rejected ascension, revalidate Bladeburner replacement policy before productive action, verify exact Sleeve faction task type and stop on ambiguous mutation, and stop Stanek charge pass on layout identity changes. No new permissions or claims of live acceptance.

## 1.0.0-rc.130 — Share admission starvation follow-up
- After 60 seconds of continuous Share wait, admit it before ordinary periodic bursts if other enabled services do not require admission. Retain root priority and actual RAM/worker/64 GB headroom checks. Idle worker admission retries every 5 seconds. Live recovery remains pending.

## 1.0.0-rc.131 — Mature fleet Formulas savings
- Protect up to the full Formulas.exe cost from available cash after the fleet fills all slots with verified baseline RAM. Incomplete or unknown inventory retains the prior reserve policy, as do non-budget program failure exceptions. Permit the one remaining 128→256 GB baseline Home upgrade only when Formulas is the scheduled program target; shared admission and base reserve still apply. Live savings and income comparison pending.

- Extend scheduled backdoor targets to progression-relevant company servers and fulcrumassets; prioritize faction unlocks, one target per scheduled pass, preserve terminal restoration and existing manual work guards. Fix missing managed faction flag on Bladeburner-capable accounts. Six-hour chart retention accepted by owner on RC.130.

- Report explicit v3.0.2 CacheReward outcomes (money, independent stock access flags, programs, stock shares, augmentations, counts of data/contract files and karma); distinguish empty scans from failed claims. No new automatic authorization or assumed 4S TIX access.

## 1.0.0-rc.132 — Deterministic game puzzle coverage and live progression
- FreshInstall_1.0 and Laika4 resolve only unique candidates from the v3.0.2 game catalogs matching the exact hint, format and length; PHP 5.4 resolves repeated-digit clues only. No additional guesses or external networking. Record RC.131 automatic Darknet Formulas.exe reward, $25m contract payout and Home upgrade; no new gate closure until remaining evidence is available.

- Managed Supervisor may reclaim only its exact opportunistic Home Share worker to admit a due job when capacity genuinely suffices; no broad coordinated RAM toggle, no unrelated process termination. Recorded live batch income, Share startup, and remote contract reclaim evidence; exact restoration remains pending.

## 1.0.0-rc.133 — Progression diagnostics
- Preserve default 24h Hacknet ROI; permit explicit 1–720h config override. On ROI rejection report best finite quote and modeled payback. Faction check distinguishes actual current work, tracked BAF work and switching policy. No new spending, work-switch or reset permission. Public MVP publication on owner-requested hold.

- Dashboard reconciles the last acquisition attempt with live Home program/TOR ownership. A cache reward or manual acquisition shows OWNED, not the obsolete budget warning or a fabricated purchase. Historical state remains intact.

## 1.0.0-rc.134 — Shared progression priorities
- Optional ordered exact augmentation names (up to 20, semicolon-separated), inherited by reachable prerequisites. Faction target and purchase ordering use the same ranks, preserve Red Pill reputation priority, budget/prerequisite gates and manual work protections. Default empty; no new permissions.

## 1.0.0-rc.135 — Hacknet ROI consistency
- Ordinary managed fallback uses the same configured horizon as full manager; default 24h unchanged. Rejected marginal quote shows positive excess seconds and modeled gain. Optional global ROI gate remains separate. Owner confirmed Dashboard Formulas ownership display fixed. Pr0verFl0 remains manual: generator exposes buffer length, not a unique password; no unsupported model claimed solved.

## 1.0.0-rc.136 — Player-work admission
- Serialize scheduled Backdoor, Faction Join, Program Create and Faction Manager launches. Queue conflicts without consuming their periodic interval; expose QUEUED/player-work reason. Faction cadence 60s (previously 300s). Preserve existing work ownership, permission and safety gates.

## 1.0.0-rc.137 — Darknet game clues
- Parse only v3.0.2 game-generated password clue filenames and exact note templates on local Darknet hosts. Deterministic solutions retain priority; otherwise select one format-matched local note candidate per target/pass. Named hints preferred, adjacent hints next, common dictionary entries only for TopPass. No raw candidate logging, external file collection, arbitrary brute force or persistent centralized clue archive. End-of-pass message refers to actual per-host results, not unconditional unsupported claim.

## 1.0.0-rc.138 — Normal game backdoor coverage
- Discover the ordinary Bitburner network rather than a fixed 15-host progression allowlist. Skip Home, player-owned, Darknet entry, world daemon, installed, unrooted and level-ineligible servers. Scheduled passes attempt up to four installs, stop admitting new installs after 60s, recheck each target and preserve existing terminal/work/maintenance guards. Manual apply continues across the eligible inventory.

- RC.138 also restores normal starter fallback on unassigned empty Cloud hosts when Formulas.exe is available; accounts for assigned parent/wave quota, retained starters and external processes. Home Share active reconciliation interval reduced from 60s to 15s, retaining command reserve and resize hysteresis.

## 1.0.0-rc.139
- RC.138 live 01:52–01:56: preview showed only NeuroFlux Governor ($5.144m); authorized auto pass made no purchase. Status confirmed NeuroFlux auto OFF, reset CONFIG DISABLED, 3 queued, cash $371.903m, TIX unavailable. RC.139 distinguishes policy-disabled NeuroFlux, budget limits and unmet eligibility; no purchase/reset permission changed. Actual automatic purchase remains pending.

## 1.0.0-rc.140
- RC.138 live 02:02–02:07: baseline started idle, 12 completed (7W/5L, 58.3%), 200 selection samples mean 0.28 ms/max 8 ms; reply started on the unfinished baseline board, 15 completed (7W/8L, 46.7%), 200 samples mean 0.49 ms/max 2 ms. Mixed-board reply is not valid comparative evidence. RC.140 adds explicit fresh-board-only `--benchmark` (1–30 completed games, 1000-turn safety ceiling), verifies opponent-specific counters after each completed game and refuses active boards; existing cycle/default strategy unchanged. Live matched benchmark pending.

## 1.0.0-rc.141
- RC.140 live 02:30:55 tracked Slum Snakes field work, auto work/switch enabled, Neural Wit Amplifier target deficit 2815.33 REP; 02:31:04 zero eligible normal backdoors; config preferredAugmentations empty. RC.141 adds read-only `baf faction --priority-check [exact augmentation name]` using the same selection and work-retention functions (no config/work change), and logs verified terminal restoration only after actual movement. Explicit configured priority behavior and future eligible backdoor restoration live evidence remain pending; do not force reset or change policy.

## 1.0.0-rc.142
- RC.141 live 15:48:13 read-only probe found darkweb / ZeroLogon; no caches opened. RC.142 adds reset-scoped last bounded graph summary (count of observed hosts, including attempted/deferred hosts and Home, not full network coverage or authenticated host count), exposes pass readiness and Home visit outcomes in read-only --check, and reports successful local game-note authentication without candidate values. No changes to exploration depth, timing, auth selection, permissions or cache policy. Live graph/restart evidence, central clue exchange and remaining interactive models still pending.

## 1.0.0-rc.143
- RC.142 owner live 2026-12-11 15:53–15:54: installed 3 files and resumed saved-profile Supervisor PID 24304; explicit depth-2 watch completed 3/3 passes at 15:54:09, :29 and :48, each reporting 4 observed hosts including home; 6 distinct observed hosts across the three passes. Read-only check between passes showed active checkpoint, ready, complete graph, rotation 78, 1 launched Home visit; no authentication or cache action by check. Successful graph exchange and repeated bounded rotation verified; not evidence of cross-branch collision prevention, interrupted restart or note-derived access. RC.143 distinguishes valid read-only check/hints invocations from exploration owners, preserving conflict handling for all mutating and malformed invocations. Potential concurrent diagnostic interruption identified by code review, not reproduced by owner. Central clue exchange and unsupported interactive models remain open.

## 1.0.0-rc.144
- RC.144 adds a reset-scoped shared bank of exact host-named Bitburner-generated game notes only, up to 64 entries, 30-minute expiry, deduplicated and merged through existing verified sequential graph exchange, including leaf discoveries. Valid legacy graph seeds/results remain readable. Conflicting shared clues defer; local adjacent/dictionary clues remain local. Completed bounded passes persist the bank on Home; diagnostics report counts only. Game-only clue values may be present in local state and transient worker arguments/result files; never external credentials or raw values in terminal logging. No additional attempts, depth, cache actions or authorization changes. Live shared-note transfer and use, interrupted restart and unsupported interactive models still pending.

## 1.0.0-rc.145
- RC.145 adds read-only per-sample income-window evidence: canonical Cloud host/RAM/managed allocation signatures (excluding transient batch children), hacking level and reset epoch; distinguishes unavailable, changed reset, changed fleet, changed skill and sampled stable. Reports start/end signatures and change counts alongside actual income/expense counters. Unknown/mixed ownership is not certified. No automatic comparison claim, policy change, new purchase, or mutation; equal sampled signatures alone cannot prove attributable ROI or control unobserved events. Live matched windows remain pending.

## 1.0.0-rc.146
- RC.146 centralizes existing maintenance mutation admission in the shared advanced entry guard, before touching feature APIs; read-only checks retain the existing maintenance policy. Real full/narrow entrypoint regression matrix covers nine entrypoints across locked/unknown capability, maintenance, augmentation lock, competing manager and read-only maintenance preview (54 scenarios). No new action permissions or automatic profile changes. Unlocked live outcomes and comparative strategies remain pending; tests are simulated Netscript observations, not live evidence.

## 1.0.0-rc.147
- RC.147 stops paper simulation before a new tick if its checkpoint was externally changed. Augmentation resume refuses conflicting active profiles, revalidates exclusive automation ownership and exact intent/profile after awaited writes and before spawning, including package/bootstrap conflicts. Callback remains one-shot: if final checks fail after consuming intent, inspect and start manually; no automatic replay. Entry-point tests exercise paper resume/conflict, exact callback launch, conflicting profile, concurrent maintenance, and read-only progression with changing epoch. No new reset, transition or live trade permission. Live outcomes remain pending.

## 1.0.0-rc.148
- RC.148 adds bounded interactive numeric gameplay for AccountsManager_4.2 and BellaCuore range puzzles using v3.0.2 in-game directional feedback; at most one interactive target and ten guesses per explorer pass, with exact model/metadata rechecks, cancellation, and ambiguity deferral. Unique EuroZone country clues and near-integer fractional-base OctantVoxel clues supported. Source: game v3.0.2 ServerGenerator.ts, authentication.ts and NetscriptFunctions/Darknet.ts. This adds the in-game feedback API to explorer RAM cost; existing RAM admission remains and actual RAM must be verified. Other unsupported interactive models remain open, no scope waiver or gate closure.

## 1.0.0-rc.149
- RC.149 adds a bounded finite-domain game puzzle engine for ambiguous Laika4/EuroZone country clues, PHP 5.4 permutations and RMS feedback, and small numeric DeepGreen, NIL, RateMyPix.Auth, Factori-Os, BigMo%od, 2G_cellular and one-digit KingOfTheHill. Max 900 candidates, 16 sampled probe candidates plus bounded arithmetic probes, ten attempts, one interactive target per explorer pass, cancellation and unambiguous in-game feedback required. Larger domains, unsupported Pr0verFl0/OpenWebAccessPoint and special Labyrinth gameplay remain deferred; TopPass remains note-driven. No general password search or external network use. Not a complete model guarantee or a live result. No additional API imports beyond RC.148; no deployment or gate closure.

## 1.0.0-rc.150
- RC.150 adds Bitburner-specific Pr0verFl0 text puzzle, explicit synthetic OpenWebAccessPoint login clue, larger numeric NIL position puzzle, bounded Labyrinth DFS with verified moves/backtracking (128 moves or existing deadline), and fractional MathML grammar support without executing clue text. Labyrinth has additional labreport RAM; no broader exploration depth or automatic profile authorization. All ordinary generator model families now have at least a bounded solver or existing game-note route; full difficulty coverage is NOT claimed. Labyrinth requires actual reachability and sufficient time/charisma/RAM; larger unsupported candidate domains and missing/ambiguous feedback still defer. TopPass is note-driven. No external network or credential handling. Live acceptance remains pending, as does owner decision on whether bounded coverage satisfies the reconstructed contract.
