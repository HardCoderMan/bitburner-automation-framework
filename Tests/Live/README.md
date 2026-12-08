# Live contract acceptance (RC.15)

Use a disposable copy of an exported game save, never the only copy of a current account. Stop BAF using `baf stop` and confirm no Supervisor/contract solver/boosters are active. This standalone test tool is not in the runtime manifest. It creates one new dummy contract per runtime type and submits the existing solver's answer once; it never intentionally submits existing contracts. Failed dummies remain in the disposable save for inspection. No reward is granted by the game. Restore the original save after tests. Do not run the test if its RAM requirement exceeds free RAM.

The 3.0.2 build (5b36fe2) source confirms createDummyContract(type,host) returns a filename or null, uses a null reward and a unique name; a successful dummy attempt returns "No reward for this contract" and removes the contract. The harness checks all of these facts. A single pass is evidence of one generated instance per type, not proof of universal correctness.

## Run after PR merge

```text
home
wget https://raw.githubusercontent.com/sonertasci/bitburner-automation-framework/main/Tests/Live/contract-acceptance.js /Tests/Live/contract-acceptance.js
mem /Tests/Live/contract-acceptance.js
run /Tests/Live/contract-acceptance.js --confirm-test-save
cat /BAF/contract-live-test.txt
```

Requires the RC.15 framework files already installed. Separate tool download only; no framework update. Return the report. A clean BN1/8 GB test is separate and may require initial RAM upgrades before this higher-RAM contract test.
