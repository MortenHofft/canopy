# Canopy

A phylogenetic tree viewer for the web, built for [gbif.org](https://www.gbif.org) and usable by anyone. It is framework-free at its core
and renders trees from a few tips to a million tips in the browser.

This is the library. The `research` branch holds the research behind it. That research compared existing
viewers, ran a spike with a test harness, and recorded measurements and the recommendation.

## Packages

| Package | What it is |
|---|---|
| [`@canopy/viewer`](packages/viewer) | The viewer: Canvas 2D, level-of-detail rendering, rectangular and radial layouts, aligned columns, events and an imperative API. No framework. |
| [`@canopy/react`](packages/react) | `<TreeView>`, a React component over the viewer. |
| [`@canopy/tree-ops`](packages/tree-ops) | Tree operations a user applies: reroot, midpoint root, ladderise, rotate, swap, reorder, collapse, prune, subtree. No rendering. |
| [`@canopy/io`](packages/io) | Newick and NEXUS parsers, a Newick writer and the `TreeModel` they produce, and `parseInWorker` for large files (see [Large files](packages/io/README.md#parsing-in-a-web-worker)). |

Examples:

- [`examples/vanilla`](examples/vanilla): no framework, with controls, events, a custom popup and a custom column.
- [`examples/react`](examples/react): `<TreeView>` with tree operations.
- [`examples/playground`](examples/playground): every option, theme token and built-in control in a side panel, on any tree.
- [`examples/explorer`](examples/explorer): the tree explorer, the styled showcase of the library and the counterpart of the playground (its look started from Reactree), with a table of which control uses which API.
- [`examples/no-build`](examples/no-build): plain HTML with an import map; no bundler and no npm on the page's side. Browser checks and benchmarks are in [`tests/browser`](tests/browser). Test trees are in
[`data/`](data); see [data/README.md](data/README.md) for what each tree is for and its licence. Design notes and the measurements behind
the viewer are in [`docs/design`](docs/design).

The packages are not published to a registry yet; their names are placeholders.

### Using the packages before they are published

**From release tarballs** (preferred). A tag `v<version>` runs `.github/workflows/release.yml`, which builds the packages and attaches
`canopy-viewer-<version>.tgz`, `canopy-react-…`, `canopy-tree-ops-…` and `canopy-io-…` to a GitHub release. The tarballs hold the built `dist/`
(per-file ES modules), so an app needs no aliases and no TypeScript upgrade. List all four you use, with their URLs, in `package.json`:

```json
"dependencies": {
  "@canopy/viewer": "https://github.com/MortenHofft/canopy/releases/download/v0.1.0/canopy-viewer-0.1.0.tgz",
  "@canopy/io": "https://github.com/MortenHofft/canopy/releases/download/v0.1.0/canopy-io-0.1.0.tgz"
}
```

The packages depend on each other at the same version (`@canopy/react` on `@canopy/viewer`); a tarball of one satisfies that when it is listed
too (checked with local `file:` tarballs of all four; the release URLs are **unverified** until the first tag is pushed). The URLs are plain
https, so the lockfile has no `git+ssh` entries. Build the tarballs yourself with `npm run build && npm pack -w packages/viewer` (and the others).

**From a git checkout** (what the first embedding in gbif-web did, as reported there; **unverified** here). The packages' `@canopy/source`
entry points are TypeScript, and a git dependency is not built, so the app has to:

- alias each `@canopy/<package>` (and `@canopy/viewer/viewer.css`) to `node_modules/canopy/packages/<package>/src/index.ts` in the bundler and in
  `tsconfig` `paths`, in every bundler config the app has (a second Vite config for a library build needs the same aliases);
- use TypeScript 5.9 or later and `lib: ES2022` (the sources use `Object.hasOwn` and generic `Uint8Array`);
- pin the commit, and watch for npm rewriting a `git+https://` dependency to `git+ssh://` in the lockfile, which fails in CI without a key.

## Quick start

```ts
import '@canopy/viewer/viewer.css';
import { parseNewick } from '@canopy/io';
import { TreeViewer, defaultControls } from '@canopy/viewer';

const viewer = new TreeViewer({ target: document.getElementById('tree')!, tree: parseNewick(text), controls: defaultControls() });
viewer.on('click', (e) => console.log(e.isTip ? e.tipId : `${e.tipCount} tips`));
```

The [viewer README](packages/viewer/README.md) lists what can be customised: controls, events, popups, columns and styling. The [API
reference](packages/viewer/docs/api.md) covers each part, and [docs/design/library.md](docs/design/library.md) explains how the library is put
together and why.

## Development

Node >= 22.7. From the repository root:

```
npm ci
npm run check          # typecheck, lint, format check, all unit tests
npm run build          # build every package into its dist/
npm run check:packages                 # after build: publint, tarball contents, tree shaking and bundle sizes
npm run test:browser -w tests/browser   # build and serve the test page and the examples, run their browser checks (needs a Chromium)
npm run dev -w examples/vanilla         # the framework-free example on http://127.0.0.1:5308
npm run dev -w examples/react           # the React example on http://127.0.0.1:5307
npm run dev -w examples/explorer        # the tree explorer on http://127.0.0.1:5309
npm run dev -w examples/playground      # the playground on http://127.0.0.1:5310
npm run build:site                      # the demo site (hub, playground, showcases, data) into site-dist/, as Vercel builds it
```

## Licence

[Apache-2.0](LICENSE). Third-party material in the examples (the explorer's toolbar icons, MIT) is listed in [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES).
