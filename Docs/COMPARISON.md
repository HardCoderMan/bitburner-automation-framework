# Ecosystem comparison and licensing review (2026-12-07)

This is a documentation-based comparison, not an execution benchmark. No competing source code was imported for RC.3.

| Project | Documented strength | BAF action |
|---|---|---|
| [Insight / alainbryden](https://github.com/alainbryden/bitburner-scripts) | Autopilot, faction/ascend orchestration, configurable reserve, extensive gameplay scripts | Measure progression and exclusive player-work handling, not just hacking cash |
| [ChrisMukherjee/bitburner](https://github.com/ChrisMukherjee/bitburner) | v3 API, progression route, automatic node destruction, type checks and mutation tests | Add API type verification and fresh-save/BitNode evidence |
| [Droid toolkit](https://github.com/TheDroidYourLookingFor/BitBurner-Scripts) | Documented adaptive controller, JIT batching, staged installation | Benchmark continuous waves and low-RAM bootstrapping; do not infer relative speed |
| [jswozny automation framework](https://github.com/jswozny/bitburner-automation-framework) | RAM-aware launcher and dashboard | Name collision: BAF is not unique; use owner-qualified branding, no exclusive-name claim |
| [Mark-Broadhurst](https://github.com/Mark-Broadhurst/bitburner) | Remote API development workflow, TypeScript, HWGW and progression modules | Consider optional development tooling, not a runtime dependency |

BAF's current distinguishing package is an integrated console/dashboard, profile-aware Supervisor, read-only diagnostics, manifest/update journal/rollback and acceptance checks. Thirty registered contract types were verified on Bitburner 3.0.2. Similar features exist elsewhere; these are not claims of uniqueness or superior performance. Remaining important gaps: actual fresh-save and unlocked API acceptance, adaptive global ROI across spending and work, full in-game Darknet puzzle coverage, measured IPvGO win rate, continuous HWGW performance, release packaging verification.

## License recommendation
MIT is a short permissive license enabling commercial/private use, modification and redistribution with preservation of copyright and license notices, and a warranty/liability disclaimer. Apache-2.0 adds explicit patent rights and conditions; GPL-3.0 is a copyleft alternative if distributed derivative source should remain open. Sources: [MIT](https://choosealicense.com/licenses/mit/), [Apache-2.0](https://choosealicense.com/licenses/apache-2.0/), [GPL-3.0](https://choosealicense.com/licenses/gpl-3.0/), [GitHub licensing](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository).

RC.3 source review: package.json declares no dependencies; a text scan of JavaScript and MJS found no imported third-party copyright/SPDX notices (aside from internal release-gate code mentioning LICENSE). This is not provenance clearance. Confirm all contributors' permission and review any copied code/assets/notices; referring to the game's API does not automatically license the game itself. Owner must confirm MIT and the copyright holder before adding a root LICENSE and SPDX field. No license was granted by this report. Keep the npm package private; GitHub Releases is the distribution channel. The project is unofficial and not endorsed by Bitburner.
