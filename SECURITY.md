# Security policy

BAF is for the Bitburner game only. Release candidates are experimental; there is no supported stable release yet. Report suspected malicious code, unsafe reset/spending, updater integrity failures or exposure of private data using GitHub **Security > Report a vulnerability** if private reporting is enabled. If unavailable, open an issue requesting a private contact channel without including the exploit, tokens or save data.

Include affected version, game build, steps, impact and sanitized logs. Do not publish live secrets. Maintainer review, fix, regression tests and coordinated advisory/release follow triage. No guaranteed response SLA.

Trust official releases from the canonical repository only. SHA256 checks detect changed bytes; they do not independently authenticate a malicious publisher. Never run unreviewed fork code or update from unknown repositories. Export game saves before testing. Fork CI must run without secrets or write tokens.
