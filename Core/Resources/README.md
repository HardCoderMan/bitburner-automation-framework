# Resources v1.0.0

Uses Config resources.homeReserveGb, cashReserveFraction and cashReserveCap. RAM capacity uses current used RAM; cash capacity uses current home cash. `readCapacity` returns a Map of rooted host capacities. No purchases or process changes occur.

`createResourceCoordinator()` is a single-owner in-memory reservation ledger intended to live inside Supervisor. Keys: `cash`, `ram:<host>`, `exclusive:<name>`. Full REP and XP boosters should request the same `exclusive:hacking-control` key before changing hacking ownership. This is a contract for future integration, not a lock enforced by the game. Adaptive workers must also obtain RAM grants. Owners must release leases after allocation/commit, and re-read actual capacity before executing; otherwise actual usage and pending reservations may be double counted. TTL is for pending grants, not permission to restart managers while a booster is active. Supervisor must reconcile running processes and reset-aware state on startup. Independent processes cannot share the ledger; request routing and persistent recovery are future Supervisor work. No cross-process atomicity or cash reservation enforcement is claimed.

Example:
```js
import { readCapacity } from './resources.js';
import { createResourceCoordinator } from './coordinator.js';
const c = createResourceCoordinator();
const snapshot = readCapacity(ns,['home']);
const grant = c.reserve({owner:'stock',key:'cash',amount:1000000,capacity:snapshot.cash.available});
if (grant) c.release(grant.id,'stock');
```

## Beta.11 shared cash budget (optional)

In `/BAF/State/config.txt`, under `resources`, add `sharedSpendPort` (0=off, 1–20 dedicated and unused by other scripts), `sharedSpendFraction` (default 0.05), and `sharedSpendWindowMs` (default 60000). Preserve all existing config keys; restart managed services so all cached config instances use the same policy. Do not enable on a port used by another script. The default is off; no port is claimed on update. The ledger is reset-scoped and volatile; a game restart can clear it. All helper-mediated attempts share the cap; rejected API attempts are conservatively charged. The first successful admission establishes the window. The current cash reserve is still checked for every purchase. This is not a global ROI scheduler, nor a guarantee against unrelated/manual spending. API reference: https://github.com/bitburner-official/bitburner-src/blob/dev/markdown/bitburner.ns.getporthandle.md (public dev docs; installed 3.0.2 runtime not tested).

`optimizeAssignments` computes maximum-weight matching over unassigned cloud hosts and unused targets using the existing estimated throughput score. Preserved valid assignments are excluded; no active wave is interrupted for score changes alone. Infeasible pairs remain unassigned.

RC.11 also covers TOR and darkweb program purchases. The shared cash window remains optional and is not a global priority scheduler.


RC.61: reject duplicate starter process identities and invalid worker RAM quotes in remote placement; re-sample capacity and ownership before each reclaim and after the final mutation; multiple active contract brokers fail closed even without a lease record. No general remote-manager migration, cross-process atomicity, new permissions or live acceptance claimed. Existing gate counts unchanged.


RC.62: apply the current productive reserve only once at stock purchase admission; compare competing productive offers against shared surplus instead of the requesting manager's private budget, while enforcing its actual fraction and reserve; reject temporally inconsistent published offers. Existing coordinated ROI opt-in unchanged. Published competitor quotes remain estimates with bounded freshness, not atomic commitments; live comparative ROI, global allocation and stock profitability remain pending. Gate counts unchanged.

RC.84: ambiguous Contract Broker invocations block remote Scheduler reconciliation even without a valid lease; a host with unknown starter-worker protocol can use free RAM but cannot reclaim starter capacity. Scheduler verifies remaining exact worker identities before each replacement kill and may restore one original worker after a rejected/throwing launch, with current target, lease, lock, script quote and RAM checks. Restoration is best-effort, never a multi-worker transaction; general remote-manager migration and live contention acceptance remain pending.

RC.85: newly opened shared cash windows retain their opening surplus and duration. Shortening the configured window cannot reset its charges early; tightening the fraction limits aggregate spending against the opening surplus, and a successful tighter admission preserves the reduced ceiling. Legacy records remain readable with their original cap and current per-action guard; their historical opening policy cannot be reconstructed. Invalid port/epoch data and malformed productive ROI estimates fail closed or are ignored. Port ownership remains dedicated and opt-in; no migration of charges between ports, no global atomic budget or live ROI claim.

RC.86: HWGW and paired preparation retain all successfully launched child PIDs even when a later launch or cancellation fails. The parent drains these PIDs before new work; restarted parents also wait for surviving same-host/same-target batch children without killing them. Reject invalid timing, delay and thread quotes. Existing protocol, gap, quotas and default policies unchanged; cross-host ownership and live throughput/fault acceptance remain pending.
