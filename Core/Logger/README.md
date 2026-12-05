# BAF Logger v1.0.0

Shared ANSI colors, Unicode icons and pure formatters. No external dependencies. All timestamps are UTC ISO 8601. RAM input is GB, durations are milliseconds, and percentage input is a ratio (0.95 = 95%).

```js
import { createLogger } from '/Core/Logger/logger.js';
import { money } from '/Core/Logger/formatter.js';
export async function main(ns) {
    const log = createLogger(ns, 'CLOUD', { output: 'both' });
    log.success('Income:', money(1e9));
}
```

Options: `level` (DEBUG/INFO/SUCCESS/WARNING/ERROR), `output` (log/terminal/both), `colors`, `icons`, `timestamps`. Defaults: INFO, log, true, true, true. `warn()` emits WARNING. All methods return whether output was emitted. Do not import this module into RAM-sensitive workers without measuring script RAM. Copy its JS dependencies to execution hosts when needed. Central Config integration and clickable links are separate future components.

Game smoke test: `run /Core/Logger/logger.js`. The warning and error examples are intentional. Node test from repository root: `node --experimental-default-type=module --test Tests/Unit/logger.test.js` (Node 22).
