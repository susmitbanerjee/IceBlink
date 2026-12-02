# 0016. Studio's stack and how iceblink serves it

- Status: Proposed
- Date: 2026-12-02

## Context

Studio is a single-page app inside the iceblink binary, served under `/studio`. The Studio rules
in AGENTS.md expect React, TypeScript and Vite ("ADR S1"; this is that ADR) and fix the
constraints: a strict Content-Security-Policy with no inline script or `unsafe-eval`, no request
leaves the page's origin, 200 KB gzip of initial JavaScript, a lazily loaded SQL editor,
virtualised lists over 100 rows, WCAG 2.2 AA, and API types generated from the Rust structs.
Engine work must never need Node, so Studio sits behind a `studio` Cargo feature.

Versions below are the ones pinned in studio/pnpm-lock.yaml and Cargo.lock, checked on
2026-12-02 against each project's docs, its package metadata, or its source in the registry.

Two things in the brief don't fit as written:

- **"With the feature on and dist missing, the build fails."** The engine gate runs
  `cargo clippy --all-targets --all-features` and `cargo nextest run`, which turn the feature on.
  A hard failure there would make every engine change need Node.
- **"Served on Iceblink's HTTP port."** Iceblink has no HTTP port yet; it speaks only Postgres.
  Studio gets its own listener, `[studio] http_listen`, which is that port from now on.

## Options

Three stacks, all built with Vite and TypeScript.

| | React 19 | Svelte 5 | Solid 2 |
|---|---|---|---|
| SQL editor | CodeMirror 6 mounts its own DOM view into a parent element (`new EditorView({parent})`), so it works with all three | same | same |
| Virtualisation | `@tanstack/react-virtual` 3.14 | `@tanstack/svelte-virtual` 3.13 | `@tanstack/solid-virtual` 3.13, which still peers on `solid-js ^1` |
| Accessible building blocks | React Aria Components 1.22 (Apache-2.0): over 50 components following the ARIA Authoring Practices, tested with screen readers | Bits UI 2.22 | Kobalte 2.0, which needs `solid-js ^2` |
| Server state | TanStack Query 5 | `@tanstack/svelte-query` 6 | `@tanstack/solid-query` 5, `solid-js ^1` |
| Bundle | Measured: React and React DOM are 67.3 KB gzip; the whole shell (with TanStack Query, the router and the app) is 81.3 KB | Not measured; compiles components to DOM updates, no virtual DOM runtime | Not measured; fine-grained updates, no virtual DOM runtime |
| Agents | Most React code in training data; the most reliable output | Svelte 5 runes are recent, so agents still mix in Svelte 4 syntax | Least known; the 1 to 2 split makes it worse |

1. **React.** The deepest ecosystem for the pieces Studio needs, and the stack agents write most
   reliably. Costs the biggest runtime, which still leaves 118 KB of the budget.
2. **Svelte 5.** Smaller bundles and less code per component. Agents are less reliable on runes,
   and the accessible component layer is thinner.
3. **Solid 2.** Smallest and fastest, but its ecosystem is split today: Kobalte needs Solid 2,
   while TanStack's Solid adapters still need Solid 1.

For bundling Studio into the binary:

1. **rust-embed 8.14** (MIT). It embeds each file with `include_bytes!`, so Cargo rebuilds when
   one changes. `#[allow_missing = true]` gives an empty set when the folder is missing, and the
   `debug-embed` feature embeds in debug builds too, so iceblink never reads Studio from disk.
2. **include_dir 0.7.4** (MIT). It doesn't document a way to allow a missing folder, and it gives
   the compiler file-tracking information only behind its unstable `nightly` feature.

## Decision

React 19 + TypeScript 7 + Vite 8, and rust-embed. Pending sign-off from the Studio owner.

- **Package manager.** pnpm 12.23.0, pinned by `packageManager` and run through corepack. The
  lock file is committed and CI installs with `--frozen-lockfile`. Node 24 is pinned in
  `studio/.node-version`, which CI's setup-node reads; `engines` with `engineStrict` refuses other
  majors. `allowBuilds: {}` blocks every dependency install script, and `minimumReleaseAge:
  10080` (minutes, so seven days) matches the Dependabot cooldown.
- **Lint and format.** Biome 2.6.8. Its a11y group maps every rule in eslint-plugin-jsx-a11y's
  `recommended` config, and `"a11y": "error"` turns on the whole group, not only Biome's
  recommended rules. The only jsx-a11y rules without an equivalent are four that are deprecated
  or off in both jsx-a11y's recommended and strict configs (`control-has-associated-label`,
  `label-has-for`, `accessible-emoji`, `no-onchange`). One tool replaces ESLint and Prettier.
- **Tests.** Vitest 5 with jsdom and Testing Library, queried by role and label. Playwright 1.65
  with `@axe-core/playwright` 4.14 (MPL-2.0, test-only) against the production build, served by
  `vite preview` with Studio's security headers, so a CSP violation fails the test.
- **Data fetching.** TanStack Query 5. Local state stays in `useState` and `useReducer`.
- **Routing.** wouter 3.13 (Unlicense, 2.1 KB gzip by its README). It nests layouts with the
  `nest` prop, reads query strings with `useSearch` and `useSearchParams`, and takes a `base` of
  `/studio`.
- **API types.** ts-rs 12 (MIT), test-only: a test in iceblink-studio writes
  `studio/src/api/types.gen.ts` from the Rust structs and fails when it is stale.
- **Serving.** axum 0.8 (MIT, from the tokio project), on the hyper and tokio already in the
  tree. Hashed files under `assets/` get `Cache-Control: public, max-age=31536000, immutable`,
  `index.html` gets `no-cache`, other paths under `/studio` get `index.html` for client routing,
  and a missing file under `/studio/assets/` is a 404. `make studio-build` writes `.br` and `.gz`
  copies with Node's own zlib, and iceblink serves the best one the client accepts, so the
  binary does no compression at runtime. The CSP and other security headers go on every answer,
  errors included.
- **The missing-dist rule.** A release build with the feature and no `studio/dist` stops with
  `compile_error!("Studio isn't built. Run make studio-build.")`. A debug build warns instead
  and answers 404 at `/studio` with the same advice, so the engine gate never needs Node.
- **Config.** `[studio] enabled = false` and `http_listen = "127.0.0.1:8123"` by default.
  `http_listen` must be loopback until password login arrives (v0.1), as `pg_listen` must, and
  this is checked even while Studio is off.

## Consequences

- Release builds need `make studio-build` first. CI's studio job uploads `studio/dist` and the
  release job builds with `--features studio`.
- React and React DOM alone are 67.3 KB gzip of the budget (a minimal Vite build of
  `createRoot` and one element, measured 2026-12-02). The SQL editor and other large screens
  must load lazily on their routes to stay under 200 KB.
- Biome replaces ESLint, so ESLint plugins can't be used. If a needed rule is missing, add it
  through a later ADR rather than running two linters.
- Corepack ships with Node 24 but not with Node 25 or later. Move pnpm to `devEngines` or a
  standalone install when Studio moves off Node 24.
- A component that truly needs inline style attributes adds `style-src-attr` through an ADR.
  Never `unsafe-eval`.
- Revisit Solid once TanStack's Solid adapters support Solid 2, and only if the budget bites.
