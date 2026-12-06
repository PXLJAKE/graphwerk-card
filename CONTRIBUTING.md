# Contributing

Thanks for helping! Graphwerk is a Home Assistant dashboard card built with Lit, TypeScript and Apache ECharts.

## Development

```bash
npm ci
npm run check   # typecheck, lint, tests, build, bundle size
npm run watch   # rebuild on change
```

Copy `dist/*.js` to `config/www/graphwerk/` in a test Home Assistant and add
`/local/graphwerk/graphwerk-card.js` as a dashboard resource (JavaScript module).

## Workflow

- `main` is always releasable. Every change goes through a pull request; nothing is pushed to `main` directly.
- Branch names: `feat/…`, `fix/…`, `chore/…`, `ci/…`, `docs/…`, `release/vX.Y.Z`.
- Commit and PR titles follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat: …`, `fix: …`).
- Pull requests are squash-merged once all checks are green.
- User-facing changes get a line under "Unreleased" in `CHANGELOG.md`.

## Releases

1. Open a `release/vX.Y.Z` pull request that sets the version in `package.json` and moves the
   "Unreleased" entries in `CHANGELOG.md` under the new version.
2. After merging, `.github/workflows/release.yml` creates the tag `vX.Y.Z` and the GitHub release
   with all files from `dist/`. Versions with a hyphen (`0.1.0-beta.1`) become pre-releases.
3. The HACS validation runs automatically after a stable release. HACS ignores pre-releases, so a
   repository whose only release is a pre-release cannot be added to HACS yet.

## Code rules

- No `eval`/`new Function` outside the explicitly marked `data_generator` feature.
- Dependencies are pinned to exact versions; GitHub Actions are pinned to commit SHAs.
- Keep the entry file small: chart types and the editor are loaded on demand.
