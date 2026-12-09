# Publishing and discovery

Repository: sonertasci/bitburner-automation-framework. The URLs in this guide assume the existing repository owner/name remains unchanged. No external setting is changed by the normal deploy script.

## License gate

MIT approved by Soner Taşcı in RC.4; see root LICENSE. Review third-party provenance and notices before publication. `package.json` is private to prevent accidental npm publish.

## Releases and tags

After pushing and testing a candidate, an authorized maintainer may create a signed or annotated tag matching package.json, manifest and runtime version. Example for this candidate (after license review and authorization):

```
git tag -a v1.0.0-rc.4 -m 'BAF v1.0.0-rc.4'
git push origin v1.0.0-rc.4
```

The tag workflow validates version, manifest and unit tests, then creates a **draft** with an archive and SHA256SUMS.txt. Prerelease tags are marked prerelease. Review the generated notes and evidence, then publish manually. Never move an existing tag or overwrite release assets. A stable draft additionally requires LICENSE and Docs/RELEASE-ACCEPTANCE.md; their presence does not prove acceptance. GitHub Packages is unnecessary for the in-game installer; use Releases, not npm. Do not use `npm publish` for this project.

## Repository settings (one-time)

GitHub repository About: description `Modular Bitburner automation framework — HWGW batching, coding contracts, cloud management and progression tools.` Topics: `bitburner`, `netscript`, `javascript`, `game-automation`, `coding-contracts`, `hwgw`, `automation`, `bitburner-scripts`. Tags (release versions) and topics (discoverability) are different. Set the website URL after Pages is live. Enable Issues and optionally Discussions. Do not change repository visibility without owner approval.

## Site and search

In Settings > Pages choose GitHub Actions. In Actions run **BAF project site** on main. The site is staged under `site/` (not `docs/`, which would collide with `Docs/` on case-insensitive macOS). Confirm the Pages URL, HTML title, description, canonical link and sitemap before submitting the sitemap to Google Search Console. Verify ownership and request indexing. A project-site sitemap can be submitted directly; robots.txt rules apply at the hostname root, not the project subpath. Indexing and ranking are not guaranteed. For a custom domain, update canonical/OG/sitemap/package homepage before publishing it and configure Pages/DNS explicitly. Share the project in relevant Bitburner community channels after the license and release checks, with honest scope and limitations.

## Acceptance before stable

RC.1 live snapshot: 8 PASS / 0 FAIL / 0 WARN / 0 PENDING, 42/42 entry points, 30/30 contract names. Rollback list and check passed. This is not a completed live acceptance. See TEST-PLAN.md for disposable fresh save, unlocked APIs, actual rollback, reset and sustained throughput. Record version, game build, test evidence, outcomes and remaining limitations in a reviewed `Docs/RELEASE-ACCEPTANCE.md` before stable. No destructive tests on the user's working save.

## Quick-start publication

After the exact release revision is reviewed, replace both REVIEWED_REF placeholders in the public one-line setup command with the published immutable release tag (or tested commit SHA). Do not advertise automatic startup until the revised installer and bootstrap have passed on the disposable 8 GB save. Existing installations continue using the updater. The installer is independently distributed and is not part of the runtime manifest payload.
