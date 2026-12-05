# Registry v1.0.0
Pure module registration and eligibility planning. No Netscript process mutation.
`createRegistry(entries)` validates unique IDs and script paths, dependencies and cycles.
Each entry: `{id, script, kind, enabled, requires, dependencies, args, intervalMs}`.
Kinds: `service`, `periodic` (positive intervalMs required), `manual`.
`requires` uses exact keys of Capabilities.flags (including camelCase). Unknown flags block execution.
`plan(snapshot, {enabled, activeIds, completedIds, availableScripts})` returns dependency-ordered eligibility, reason codes and autoStart candidates. Missing inputs fail closed. Manual modules never auto-start. Service dependencies must actually be active; other dependencies must have completed and remain eligible. Supervisor must supply current observations, validate file presence, enforce periodic deadlines, handle reset epochs, RAM and process ownership. autoStart is a candidate, not a launch authorization.
`modules.js` intentionally starts empty: existing legacy scripts have not yet been migrated. Register migrated executable modules only. No placeholder or speculative paths are activated.
