# Contributing to BAF by Soner Taşcı

Community contributions are welcome. Open an issue or discussion before large architectural changes. Fork the repository, create a focused branch and submit a pull request against `main`. Do not request direct write access or include saves, tokens, credentials, personal data or real-world hacking tools.

- Keep existing profiles and low-RAM bootstrap compatible; capability-gate game APIs and preserve explicit opt-in for destructive or spending actions.
- Document assumptions, game version, limitations and any copied material. Submit only work you have the right to contribute under MIT, preserving third-party notices. Sign off commits with `git commit -s` to certify the [Developer Certificate of Origin](https://developercertificate.org/). This is a contribution policy, not a currently enforced DCO check.
- Run Node 22+, `npm run manifest`, `npm test`, `git diff --check`. Include regression tests, and screenshots or sanitized reports for game behavior; mock tests are not live acceptance.
- Changes to update URLs, installer, release workflow, reset, shared spending, locks and privileges require explicit maintainer review. No external code download or telemetry without documented approval.
- The maintainer reviews the entire diff, including tests and workflows. CI passing is necessary but not sufficient. No auto-merge for external contributions. Only authorized maintainers publish official releases.

Forks may be distributed under MIT. Do not imply your fork is an official BAF release. Use a distinct name or prominent fork notice, and retain copyright and license notices. This is an authenticity request, not an additional restriction on MIT rights.
