# Rollback v1.0.0
Run on home. Requires Installer and Updater source files at their existing Tools paths.

- `run /Tools/Rollback/rollback.js --list`: list update journals.
- `run /Tools/Rollback/rollback.js --check`: read-only preview (default).
- `run /Tools/Rollback/rollback.js --apply`: restore newest non-restored journal.

Stop BAF processes before applying. Do not run package operations concurrently. The tool checks local files before writing, refuses unexpected edits, removes files added by the update and restores previous contents. Interrupted restores retain a pending journal; rerun apply after resolving errors. Journals are retained. It does not restore game state, legacy scripts, or remote deployed copies. Tools are excluded from the current managed manifest and require separate download. No services are started or stopped automatically.
