# BAF Config v1.0.0

`resolveConfig(overrides)` validates partial settings and returns immutable merged defaults. Unknown keys and invalid values are rejected. `loadConfig(ns)` loads `/BAF/State/config.txt` on home, or returns defaults when absent. Invalid files throw; callers must stop the affected module, not silently trade or reset. `saveConfig(ns, overrides)` replaces the complete configuration with validated defaults plus overrides; it is not an incremental patch. Only the future central supervisor/config command should write it (single writer). No automatic resets or live trading are enabled by default. These settings are contracts for future integration; legacy scripts remain unchanged. Resources values are policy inputs, not enforced limits yet. Home reserve is capped by the future allocator for small machines. Stock live must be explicitly enabled. No Node dependencies.

```js
import { loadConfig } from './Core/Config/config.js';
import { createLogger } from './Core/Logger/logger.js';
export async function main(ns) {
  const config = loadConfig(ns);
  const log = createLogger(ns, 'SYSTEM', config.logger);
  log.info('Config loaded');
}
```
