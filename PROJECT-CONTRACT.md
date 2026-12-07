# BAF project contract — reconstructed working draft

Source: recovered project decisions and existing 0.12.0/0.12.1 release notes. This is **not** a verbatim copy of the complete prior chat contract; that text was not retrievable. Do not mark it approved until reviewed. The beta package is an integration candidate, not completion of every item.

- Fresh account must not require Formulas.exe, Singularity, cloud, Hacknet, faction or augmentations. Capability gates must distinguish unavailable/unknown; fallback on available APIs. Actual clean-save tests required.
- Preserve canonical folder paths and module contracts, isolate worker and manager responsibilities, preserve unrelated scripts and user configuration.
- Coordinate RAM, cash, processes, target ownership and exclusive work; avoid resource conflicts and repeated restarts. Read-only checks must not mutate game state.
- Start, stop, recovery, upgrade, rollback, and lifecycle must be safe, explicit and testable. Spending, live trading, irreversible resets and mutually exclusive faction decisions require policy and user authorization.
- One integrated beta package, then real game acceptance, then corrective patches/hotfixes. No stable-release claim until acceptance.
- Track Resource Engine, HWGW, boosters, Darknet, IPvGO, stock, contracts, faction/augmentation/Singularity, gang/corporation/Bladeburner/sleeve/Stanek, BitNode/Source-File, infiltration, recovery, UI, package tools, CI and documentation. See ROADMAP for evidence and remaining gaps.
