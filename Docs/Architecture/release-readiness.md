# Release readiness — 0.7.0-dev

Fresh installation (home, sufficient RAM):

```
wget https://raw.githubusercontent.com/HardCoderMan/bitburner-automation-framework/main/Tools/Installer/installer.js /Tools/Installer/installer.js
run /Tools/Installer/installer.js --setup
```

Setup verifies managed scripts and updater/rollback against the manifest, preserves conflicting files, installs missing aliases without overwriting custom aliases. It does not start services. `baf doctor` reports file presence, eligible module RAM and supervisor RAM. `baf start` previews; apply explicitly only when ready. Existing users must update using the updater, not setup. Tools are not yet self-updating. FNV checksum detects accidental mismatch, not malicious repository changes. Use a trusted pinned commit for releases. Fresh 8 GB home and BitNode runtime have not been validated. The full system may not fit; minimal startup remains a release blocker.

Deferred: unified dashboard/shell with themed output, direct command results, history, navigation, live progress, capability-aware startup, batch process budget, full booster coordination, automatic tool updates, clean BitNode runtime validation. Do not mark stable before those are verified. Shell remains optional and unchanged in this patch.
