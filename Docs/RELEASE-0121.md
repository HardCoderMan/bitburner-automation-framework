# BAF 0.12.1-dev — command loader hotfix

Replace direct route re-export with a regular relative import and local export, preserving the public ROUTES contract and Node compatibility. Add a regression test. Regenerate manifest before deployment. No manager behavior changes. In-game verification: refresh commands.js directly if the alias cannot launch, run `baf update`, `baf version`, `baf audit`, `baf health`, and `baf performance`.
