# State v1.0.0
Home-only storage under `/BAF/State/<key>.txt`. No external dependencies. `config` is reserved for Core/Config.

```js
import {readState,writeState,isLocked,setLock} from './Core/State/state.js';
// Example inside main(ns), adjust import relative to the calling file.
await writeState(ns,'rep-booster',{goal:2500});
const result = readState(ns,'rep-booster');
await setLock(ns,'stock-lock',true,'augmentation preparation');
if (isLocked(ns,'stock-lock')) return;
```

Scopes: `augmentation` (default) expires after either reset; `bitnode` survives augmentation only; `persistent` survives both **if the underlying file survives**. Uses `ns.getResetInfo()` independently of optional capability probes, avoiding their RAM costs. Status: `missing`, `active`, `stale`, `invalid`, `unknown`. Stale records are not returned as active. Invalid records are preserved and cannot be overwritten through this API. Inspect and back up damaged files manually before recovery. Lock reads fail closed for invalid/unknown epochs. A lock is a cooperative protocol, not a game-level restriction. Assign a single writer per key; no atomic transaction or multi-process mutex is provided. Save verification is not a crash-proof backup. Only store JSON-compatible data; no PID restoration across resets. Legacy managers are not migrated in this package. Unit tests mock Netscript; in-game RAM and reset behavior still require verification.
