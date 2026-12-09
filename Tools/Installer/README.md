# BAF Installer

Run `npm run manifest` and `npm test` before publishing. The installer downloads and verifies all manifest-listed runtime scripts; `--setup` also installs the updater and rollback tools and registers missing aliases without replacing user aliases. Existing differing files are refused. FNV-1a checks accidental corruption, not authenticity; trust the repository. Main is mutable; a reviewed commit can optionally be pinned with `--ref`.

## Quick install (one terminal line)

For a new game, copy the following complete line into the Bitburner terminal. Replace both REVIEWED_REF values with the same reviewed immutable SHA or published release tag. Do not use an unreviewed moving branch. This downloads the canonical installer, verifies and installs the manifest and tools, registers aliases without replacing existing aliases, then explicitly requests a fresh idle-Home bootstrap.

```text
home; wget https://raw.githubusercontent.com/sonertasci/bitburner-automation-framework/REVIEWED_REF/Tools/Installer/installer.js /Tools/Installer/installer.js; run /Tools/Installer/installer.js --setup --start --ref REVIEWED_REF
```

A standalone colored ASCII setup panel displays live verification and installation progress, file counts, elapsed time and results; a bounded ANSI text fallback is used if terminal rendering is unavailable. `--check` remains an optional read-only preview; "to install" is not an error. Omit `--start` for install only. The bootstrap does not authorize automatic spending; installation and startup require adequate RAM. On an existing installation use `baf update`; auto-start is refused if any manifest file was already installed or Home is busy. A completed install is not rolled back for a startup failure. Verify the terminal reports `BAF bootstrap active` before treating startup as successful. If auto-start is skipped, inspect the reason and use `run /Core/Bootstrap/bootstrap.js` when safe. A fresh game has no BAF alias until installation.

## Manual acceptance path

On a disposable fresh save, execute one command at a time:

```text
home
wget https://raw.githubusercontent.com/sonertasci/bitburner-automation-framework/main/Tools/Installer/installer.js /Tools/Installer/installer.js
run /Tools/Installer/installer.js --setup --check
run /Tools/Installer/installer.js --setup
run /Core/Bootstrap/bootstrap.js
```

Check actual RAM requirements using `mem /Tools/Installer/installer.js` and `mem /Core/Bootstrap/bootstrap.js`. Installation and bootstrap require enough free home RAM and internet access for downloads. If installer does not fit on a clean save, initial manual income/RAM upgrade or a separately validated low-RAM installer is required. RC.78 initial clean 8 GB installation and automatic bootstrap launch succeeded with the earlier 4.75 GB installer; managed handoff to 32 GB and positive 120-second hacking income subsequently passed; separate 16 GB and ownership-safe stop/recovery evidence remain pending. The presentation revision requires a fresh RAM/visual check. The direct bootstrap avoids dispatcher RAM overhead. RC.25 bootstrap attempts automatic managed handoff when actual home RAM permits. If stopping it manually, use native `ps` / `kill PID` on home to stop the bootstrap controller first, then `run /Core/Bootstrap/bootstrap.js --stop` to stop its tagged workers. Do not run a second controller. Use `baf doctor` and `baf acceptance` when RAM permits.

For an existing installation use `baf update`; do not reinstall over existing files. Separate tool refresh is needed only if tool files change. Export a save before rollback or reset tests.

## Existing installations: GitHub owner migration

The canonical repository owner is now `sonertasci`. Export a game save, close the BAF dashboard/shell and ensure no installer, updater or rollback operation is running. On `home`, replace the separate installer tool from the reviewed canonical repository (use a reviewed commit or release ref instead of `main` when available):

```text
wget https://raw.githubusercontent.com/sonertasci/bitburner-automation-framework/main/Tools/Installer/installer.js /Tools/Installer/installer.js
baf update --check
```

Only apply `baf update` after a successful preview. The updater imports its repository URL from the installer; the framework update does not replace this separate tool. Do not reinstall or remove `/BAF` state or journals. Verify `baf acceptance` after applying. The old owner URL is not a trusted long-term update source.

### RC.79 capacity-limited resume

A committed source update and service resume verification are separate outcomes. Fresh, matching managed-Supervisor RAM admission may defer optional services without failing a source update; missing hacking, unexplained missing eligible services, and duplicates remain errors. Refresh the separately distributed updater from the exact reviewed commit after confirming no package operation is running; verify the current source version and journal first. Do not rollback or restart blindly on a resume warning. This tool-only fix does not change runtime version or require runtime reinstallation.
