# Publishing and discovery

Repository: HardCoderMan/bitburner-automation-framework. The URLs in this guide assume the existing repository owner/name remains unchanged. No external setting is changed by the normal deploy script.

## License gate

Recommendation: MIT, if the copyright owner agrees and all third-party contributions are compatible. No license has been granted by this change. Do not publish a public distribution until ownership and third-party notices have been reviewed and the owner has chosen a license. `package.json` is private to prevent accidental npm publish.

## Releases and tags

After pushing and testing a candidate, an authorized maintainer may create a signed or annotated tag matching package.json, manifest and runtime version. Example for this candidate (after license review and authorization):

```
git tag -a v1.0.0-rc.2 -m 'BAF v1.0.0-rc.2'
git push origin v1.0.0-rc.2
```

The tag workflow validates version, manifest and unit tests, then creates a **draft** with an archive and SHA256SUMS.txt. Prerelease tags are marked prerelease. Review the generated notes and evidence, then publish manually. Never move an existing tag or overwrite release assets. A stable draft additionally requires LICENSE and Docs/RELEASE-ACCEPTANCE.md; their presence does not prove acceptance. GitHub Packages is unnecessary for the in-game installer; use Releases, not npm. Do not use `npm publish` for this project.

## Repository settings (one-time)

GitHub repository About: description `Modular Bitburner automation framework — HWGW batching, coding contracts, cloud management and progression tools.` Topics: `bitburner`, `netscript`, `javascript`, `game-automation`, `coding-contracts`, `hwgw`, `automation`, `bitburner-scripts`. Tags (release versions) and topics (discoverability) are different. Set the website URL after Pages is live. Enable Issues and optionally Discussions. Do not change repository visibility without owner approval.

## Site and search

In Settings > Pages choose GitHub Actions. In Actions run **BAF project site** on main. The site is staged under `site/` (not `docs/`, which would collide with `Docs/` on case-insensitive macOS). Confirm the Pages URL, HTML title, description, canonical link and sitemap before submitting the sitemap to Google Search Console. Verify ownership and request indexing. A project-site sitemap can be submitted directly; robots.txt rules apply at the hostname root, not the project subpath. Indexing and ranking are not guaranteed. For a custom domain, update canonical/OG/sitemap/package homepage before publishing it and configure Pages/DNS explicitly. Share the project in relevant Bitburner community channels after the license and release checks, with honest scope and limitations.

## Acceptance before stable

RC.1 live snapshot: 8 PASS / 0 FAIL / 0 WARN / 0 PENDING, 42/42 entry points, 30/30 contract names. Rollback list and check passed. This is not a completed live acceptance. See TEST-PLAN.md for disposable fresh save, unlocked APIs, actual rollback, reset and sustained throughput. Record version, game build, test evidence, outcomes and remaining limitations in a reviewed `Docs/RELEASE-ACCEPTANCE.md` before stable. No destructive tests on the user's working save.
