# Terminal v1.0.0

Read-only terminal presentation adapter for BAF. Imports the shared Logger. `findPath(scan,target,origin)` uses BFS over the visible scan graph. `connectCommand(path)` produces a home-relative manual route. `printServerLink(ns,target,options)` emits a native AutoLink when available, otherwise a plain route. Options: `links: false`, `label`, `logger` (Logger options). Returns `{found, clickable, path, command}` on a successful lookup; `clickable` means rendered, not connected.

In-game smoke test (after deploying Core/Logger and Core/Terminal to home):

```
run /Core/Terminal/terminal.js n00dles
run /Core/Terminal/terminal.js n00dles --plain
```

Test from home first, then verify clicking from another terminal location. No DOM manipulation, automatic backdoor, arbitrary command links or file links. AutoLink creation has a documented 5 GB RAM cost, even if the fallback branch runs due to Netscript static RAM accounting. Keep this adapter out of money workers. Only visible network routes are covered; special darknet traversal is outside scope. Actual game UI and RAM not tested by Node mocks.

Reference: https://github.com/bitburner-official/bitburner-src/blob/dev/markdown/bitburner.userinterface.createconnectlink.md
