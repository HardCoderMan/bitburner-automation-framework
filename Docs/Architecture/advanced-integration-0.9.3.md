# Advanced integration 0.9.3-dev

- Terminal progress uses React state/effect hooks instead of useSyncExternalStore. A synchronous initialization failure now reports its reason before falling back to colored terminal lines. Actual in-game rendering still requires validation; asynchronous React rendering errors may not be captured.
- IPvGO `--play [max turns]` plays the current board only, using the existing heuristic, with a bounded turn count (default 100, maximum 1000). It passes only if no legal move is found. It stops on non-Black turns and does not reset a board. This is not a strong Go strategy or continuous multi-game service.
- Outstanding: full Darknet, faction and augmentation automation, advanced BitNode managers, atomic RAM and budget coordination, complete Master Checklist export, and game compatibility tests. No automatic reset is added.
