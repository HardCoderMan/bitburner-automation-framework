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
