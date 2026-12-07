# Bitburner Automation Framework (BAF)

**1.0.0-beta.1 — integration candidate; not a completed master contract.**

Modular automation for Bitburner 3.x. Target game build: 3.0.1 (3162fd2). Node tests are not in-game tests. Review [PROJECT-CONTRACT.md](PROJECT-CONTRACT.md), [ROADMAP.md](ROADMAP.md), [TEST-PLAN.md](TEST-PLAN.md), [TEST-RESULTS.md](TEST-RESULTS.md) and [CHANGELOG.md](CHANGELOG.md) before deploying.

## Developer checks

Node.js 22 or newer; no dependencies needed.

```sh
npm run manifest
npm test
```

## Existing installation (recommended beta test)

For the standard deployment, use the supplied release script on a clean, synchronized `main` branch of `HardCoderMan/bitburner-automation-framework`. The script verifies the base and package, regenerates the manifest, tests, commits and pushes. Close BAF dashboard, shell and manual jobs/boosters. Preserve the game save before testing. Do not delete `/BAF/State` or journals.

In the game terminal (after the deployment succeeds):

```text
home
baf version
baf health
baf update --check
baf update
baf version
baf audit
baf health
baf status
baf performance
```

The updater stages and checks the source manifest, journals changes, and attempts to resume the saved managed profile. If update/resume fails, stop and inspect output; do not blindly restart or reset. Use `baf rollback --list`, `baf rollback --check`, then `baf rollback` (confirmation required) when appropriate. Rollback covers framework source changes, not game actions. The old updater can fetch this candidate by commit SHA; it cannot parse beta tags. Installer/updater/rollback tooling is distributed separately from the framework payload; do not assume `baf update` refreshes the tools themselves. See the manifest `tools` section. Only refresh tools from the same reviewed commit after core smoke tests.

## Fresh install

After publication, download installer from the reviewed commit rather than a moving branch. See [Tools/Installer/README.md](Tools/Installer/README.md). Start with `baf bootstrap` if RAM prevents full supervision; stop the starter worker before `baf start`. Full 8 GB clean-profile compatibility is not yet verified.

## Progression controls

`baf start` preserves the stored profile. Spending and live trading remain opt-in (`--invest`, `--live-stock`); `--advanced` enables scheduled programs/backdoors. New `--progression` enables the bounded periodic gang recruitment, Bladeburner recovery, sleeve recovery, Stanek charge and faction join/work tasks, subject to capabilities and RAM. Do not enable these on the initial smoke test. If BAF is already running, `baf stop` then `baf start --progression` explicitly enables this group while preserving other saved flags. This may change in-game membership, work and tasks; use only when desired. No automatic augmentation or BitNode reset is included.

Read-only commands: `baf progression`, `baf infiltration`, `baf darknet --check`, `baf audit`, `baf capabilities`, `baf doctor`. Darknet cache collection is explicit and local to a Darknet host; it is not a password solver, network traversal or deployment system.

## Scope

`Core/`, `Manager/`, `Booster/`, `Worker/`, `Analyzer/`, `Tools/`, `Tests/`, `Docs/` retain their existing casing and canonical paths. No license was selected in the supplied repository; do not treat a public source repository as an open-source license grant.

### Beta.2 candidate
Includes UI improvements and bounded progression/economy changes. See ROADMAP.md for unfinished features and TEST-PLAN.md for live acceptance. Corporation office maintenance is explicit (`baf corporation --maintain`); it does not found or expand a corporation. No automatic reset is enabled.

### Beta.3 partial candidate
Existing profiles unchanged. Optional `batch.adaptiveQuotas: true` in `/BAF/State/config.txt` enables experimental timing-demand allocation (merge into existing JSON; do not replace other settings). It can change quotas and restart affected batch assignments; benchmark before/after, revert to false if throughput falls. `baf gang --manage` and `baf sleeve --train-idle` are explicit one-shot actions, not enabled by default. Gang task selection is heuristic; no equipment purchase, ascension or warfare. See roadmap for remaining work.

### Beta.4 — core resource and spending checkpoint
The cloud process plan counts parent processes and observed non-BAF cloud processes in the configured ceiling. Existing assignments may restart once after upgrading. Shared synchronous purchase guards protect the current reserve and safety locks for cloud, Hacknet (including hash investment), live stock, augmentation and home upgrades. Existing opt-in settings are unchanged. The ceiling is a snapshot, not a guarantee against external jobs launched later. `baf update` defaults to `main`; pinned refs remain optional. See ROADMAP.md for remaining work.
