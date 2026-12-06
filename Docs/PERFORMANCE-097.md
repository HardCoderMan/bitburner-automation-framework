# v0.9.7-dev — Cloud wave budget and performance diagnostics

- Configuration: `batch.processBudget` (integer 100–12800; default 6400). Existing configs are merged with defaults. With 25 cloud hosts the limit is 64 concurrent HWGW batches per host, i.e. up to 6400 ordinary batch worker processes in total. The quota is a static division, not a global atomic scheduler. Preparation workers, loop managers, and other processes are excluded. Changing the quota can cause managed loops to be redeployed at the next manager scan.
- Target scoring and execution use the same quota. Per-wave limits still account for time and available RAM. Cloud deployment includes the shared budget dependency.
- `baf performance` reads per-host RAM utilization and process counts without changing processes. It is a snapshot, not a CPU or income benchmark.
- The default quota is deliberately lower than the old 128 per host. Actual income may decrease. Compare equivalent 600-second income windows after preparation has stabilized. To restore the previous ceiling on 25 hosts, set `batch.processBudget` to 12800 in `/BAF/State/config.txt` while preserving existing settings.
- Still open: global scheduling, cross-process atomic resource and cash reservations, idle RAM assignment, real game benchmarking, remaining advanced automation, UX and release requirements.
