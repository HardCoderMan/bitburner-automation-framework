# BAF project contract — reconstructed working draft

Source: recovered project decisions and existing 0.12.0/0.12.1 release notes. This is **not** a verbatim copy of the complete prior chat contract; that text was not retrievable. Do not mark it approved until reviewed. The beta package is an integration candidate, not completion of every item.

- Fresh account must not require Formulas.exe, Singularity, cloud, Hacknet, faction or augmentations. Capability gates must distinguish unavailable/unknown; fallback on available APIs. Actual clean-save tests required.
- Preserve canonical folder paths and module contracts, isolate worker and manager responsibilities, preserve unrelated scripts and user configuration.
- Coordinate RAM, cash, processes, target ownership and exclusive work; avoid resource conflicts and repeated restarts. Read-only checks must not mutate game state.
- Start, stop, recovery, upgrade, rollback, and lifecycle must be safe, explicit and testable. Spending, live trading, irreversible resets and mutually exclusive faction decisions require policy and user authorization.
- One integrated beta package, then real game acceptance, then corrective patches/hotfixes. No stable-release claim until acceptance.
- Track Resource Engine, HWGW, boosters, Darknet, IPvGO, stock, contracts, faction/augmentation/Singularity, gang/corporation/Bladeburner/sleeve/Stanek, BitNode/Source-File, infiltration, recovery, UI, package tools, CI and documentation. See ROADMAP for evidence and remaining gaps.

## Owner-approved distributed RAM requirements (RC.25)

- Start from an unmodified 8 GB home without paid API unlocks. Use a bounded micro control plane and rooted network RAM; no automatic purchases unless authorized.
- Inventory actual free RAM per host; no aggregate-RAM admission for a single thread. Reserve home control capacity and prioritize root/income over opportunistic work.
- Re-evaluate placement after home upgrades, server availability changes and process exits. Move eligible work toward home only when capacity and ownership permit; prevent duplicate managers, avoid unnecessary restarts, preserve unrelated jobs.
- Keep authoritative state and configuration on home; remote modules require explicit stateless contracts or a validated home message protocol. Never blindly copy a stateful manager to a remote host.
- Automatic bootstrap-to-managed transition, ownership-safe stop/recovery and read-only diagnostics must pass real 8/16/32 GB tests and upgrade transitions. These are acceptance requirements, not claims of completed implementation.

## Owner-approved Infiltration scope (2026-12-11, RC.136)

Gate 17 is limited to the supported public Netscript API: read-only location inventory, estimated difficulty and cash/REP rewards, ranking by reward per clearance and non-dominated alternatives. Minigames, travel and reward claims remain manual. No UI injection or unsupported gameplay automation required. Owner explicitly accepted this boundary after live 35/35 location inventory and eight eligible ranked alternatives at difficulty 3.49. Gate 17 CLOSED; this decision does not approve the entire reconstructed contract, authorize other mutations, or waive remaining gates.
