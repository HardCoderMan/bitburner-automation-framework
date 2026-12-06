# BAF UX and migration roadmap

Implemented in this package: compact logger with optional legacy format and UTC time, grouped capabilities report, shared theme, count-based progress output, read-only dashboard snapshot, central development version, short dashboard command. Updater and rollback use progress output; bootstrap tools remain manually updated.

Remaining: live dashboard and navigation, separate shell with command dispatch, preserve terminal location where supported, native sidebar only if safely supported, reduce game-generated prefixes in custom UI, complete Darknet/IPvGO read-only probes, note-scanner exclusions, structured reports for other modules, package-tool self-update and safe rollback, integration with registered managers and workers, beginner RAM budget tests, reset and stock liquidation safety, advanced BitNode capability integration, two-command installation. No legacy services should be stopped until replacement tests pass. Do not auto-install augmentations or enter a new BitNode without explicit consent.

Progress must reflect measured stages; no estimated percentage for unknown work. Terminal uses throttled lines, not a live animated widget. UI is optional and must not own automation state.
