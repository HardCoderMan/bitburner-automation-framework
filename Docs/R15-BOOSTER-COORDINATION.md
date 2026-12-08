# R15 booster coordination increment

REP replacement stages remote worker copy first and rechecks safety, income-worker occupancy and RAM. Adaptive REP releases only its tagged share when an income worker appears. XP rechecks eligibility, stop/augmentation lock, goal and available RAM after staging. Full-mode authorization and recovery are preserved. Both loops exit on an augmentation lock. Existing modes and configuration defaults are unchanged.

Limitations: cooperating processes only; tags do not authenticate origin. Full-mode suspension still requires separate review and live tests; no global atomic RAM allocator, no measured performance claim. Nine lifecycle/admission cases plus host path handling are tested with mocked APIs. Actual Netscript RAM, concurrent tasks and booster recovery must be verified on a disposable save.
