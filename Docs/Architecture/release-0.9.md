# BAF 0.9.0-dev — integration candidate

- Cap of 128 batches per wave per cloud host (512 child processes), applied in both scoring and execution. Conservative tuning, not a claim of higher income. Compare on equal hardware after target preparation.
- Optional capabilities defer startup; full legacy takeover still fails closed if required services fail to start. Supervisor itself still requires sufficient RAM.
- Low-RAM starter: `run /Core/Bootstrap/bootstrap.js` on clean home; it spawns a basic n00dles worker. Check RAM with `mem` first. Stop the starter worker before starting the full framework.
- Shell shows version, home manager status and capabilities directly; other commands still dispatch to game terminal. Arrow keys recall history.
- Optional live progress in separate script log window: `baf update --check --live`. Native terminal output remains append-only in BAF.
- Refresh tools separately using `Tools/Installer/refresh-tools.js`; backups are separate from core rollback journals. The installer itself still requires manual refresh.
- Not stable: FULL boosters, safe manager-level dashboard controls, automatic advanced modules, native sidebar integration, full low-RAM lifecycle, auto-update scheduling, and clean BitNode testing remain outstanding. Do not reset the BitNode before exporting a game save and verifying the GitHub installer.
