# Contributing

Graphwerk is open source under the Apache-2.0 license. Help is welcome.

- **Report problems and wishes** in the [issues](https://github.com/PXLJAKE/graphwerk-card/issues). The YAML of the card and a picture help most. Leave out private values.
- **Code**: the rules for branches, commits, tests and releases are in [CONTRIBUTING.md](https://github.com/PXLJAKE/graphwerk-card/blob/main/CONTRIBUTING.md).

## Building it yourself

```bash
npm ci
npm run check   # typecheck, lint, tests, build, bundle size
npm run watch   # rebuild on change
```

`dev/preview.html` shows the cards with example data. The pictures and examples of the README are generated from `dev/examples.js` with `node scripts/readme.cjs`.

## This website

The sources of this website are in the folder `website/` of the repository. `website/build.sh` builds it, `website/check_links.py` checks every link. Every release carries the built website as `graphwerk-docs-<version>.zip`.
