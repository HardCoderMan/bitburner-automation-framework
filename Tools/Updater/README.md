# BAF Updater v1.0.0

Run on home after Installer and Updater scripts have been downloaded. Default and `--check` only compare local files with the remote manifest. `--apply` explicitly allows writes and requires all BAF runtime scripts on the scanned network to be stopped. Do not launch BAF services or another package operation during apply. Legacy root-level scripts are not touched.

Uses Installer schema 1 and FNV-1a checksums. Prefer immutable commit refs (`--ref <40 hex SHA>`) for consistent downloads. A mutable branch can change mid-download; checksum errors abort before runtime files are written. Checksums are not authentication.

Each update preserves a journal at `/BAF/update-journal-*.txt` with before and after contents. Successful updates retain committed journals; failed writes attempt restoration and retain a recovery journal. Interrupted or corrupt journals block further updates. Do not manually delete pending journals. Rollback CLI is a separate forthcoming module. No automatic service stop/start, remote worker redistribution, deletion of removed files, or update of Tools scripts is implemented. Keep backups outside the game as well. File replacement is not atomic; unexpected content or a crash can require manual recovery. Installer does not record a baseline; changes to any manifest-listed local file are included in preview and backed up on apply.
