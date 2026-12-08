# BAF Installer

Run `npm run manifest` and `npm test` before publishing. The installer downloads and verifies all manifest-listed runtime scripts; `--setup` also installs the updater and rollback tools and registers missing aliases without replacing user aliases. Existing differing files are refused. FNV-1a checks accidental corruption, not authenticity; trust the repository. Main is mutable; a reviewed commit can optionally be pinned with `--ref`.

On a disposable fresh save, execute one command at a time:

```text
home
wget https://raw.githubusercontent.com/sonertasci/bitburner-automation-framework/main/Tools/Installer/installer.js /Tools/Installer/installer.js
run /Tools/Installer/installer.js --setup --check
run /Tools/Installer/installer.js --setup
run /Core/Bootstrap/bootstrap.js
```

Check actual RAM requirements using `mem /Tools/Installer/installer.js` and `mem /Core/Bootstrap/bootstrap.js`. Installation and bootstrap require enough free home RAM and internet access for downloads. If installer does not fit on a clean save, initial manual income/RAM upgrade or a separately validated low-RAM installer is required. Actual fresh 8 GB install and bootstrap have not been verified in-game. The direct bootstrap avoids dispatcher RAM overhead. RC.25 bootstrap attempts automatic managed handoff when actual home RAM permits. If stopping it manually, use native `ps` / `kill PID` on home to stop the bootstrap controller first, then `run /Core/Bootstrap/bootstrap.js --stop` to stop its tagged workers. Do not run a second controller. Use `baf doctor` and `baf acceptance` when RAM permits.

For an existing installation use `baf update`; do not reinstall over existing files. Separate tool refresh is needed only if tool files change. Export a save before rollback or reset tests.

## Existing installations: GitHub owner migration

The canonical repository owner is now `sonertasci`. Export a game save, close the BAF dashboard/shell and ensure no installer, updater or rollback operation is running. On `home`, replace the separate installer tool from the reviewed canonical repository (use a reviewed commit or release ref instead of `main` when available):

```text
wget https://raw.githubusercontent.com/sonertasci/bitburner-automation-framework/main/Tools/Installer/installer.js /Tools/Installer/installer.js
baf update --check
```

Only apply `baf update` after a successful preview. The updater imports its repository URL from the installer; the framework update does not replace this separate tool. Do not reinstall or remove `/BAF` state or journals. Verify `baf acceptance` after applying. The old owner URL is not a trusted long-term update source.
