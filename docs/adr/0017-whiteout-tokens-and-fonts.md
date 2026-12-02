# 0017. Whiteout tokens, fonts and the component gallery

- Status: Proposed
- Date: 2026-12-02

## Context

S2 builds Studio's design system, Whiteout, from a brief that lists every token, and from the
Studio v2 boards and the Whiteout system sheet in the design canvas. Building it turned up
places where the brief, the boards and the Studio rules disagree, and it needs the Geist fonts,
which means new dependencies.

## Options

For the fonts:

1. **`@fontsource-variable/geist` and `@fontsource-variable/geist-mono` 5.3.0** (OFL-1.1,
   about 180 KB each unpacked). One variable woff2 per subset, so Studio can ship latin and
   latin-ext only. Dependabot keeps them current with the other npm packages.
2. **Vercel's `geist` package 1.9.2** (OFL, 8.3 MB unpacked). Whole fonts, not subset by
   script, so Studio would ship glyphs it never draws.
3. **Copy the woff2 files into the repository.** No dependency, but no updates either.

## Decision

Option 1. `src/tokens/fonts.css` declares its own `@font-face` rules for the two subsets, with
Fontsource's unicode ranges and `font-display: swap`. The OFL texts ship in `dist/licenses/` and
NOTICE names them. A test fails if they drift from the packages' own LICENSE files.

Where the sources disagree:

- **Glyphs that fall back.** Neither subset of either family has `→`, `↵`, `⇧`, `⌘` or `≥`, and
  Geist Mono's `symbols2` subset lacks them too. They fall back to `system-ui` or `ui-monospace`.
  `₹`, `↑` and `↓` come from the shipped files. `tests/unit/fonts.test.ts` reads each woff2's
  cmap and fails if this list changes.
- **fg-4 as text.** The boards draw some text in fg-4 (#9BA1A9): nulls, column types and line
  numbers. The brief says fg-4 is never text, so Studio uses fg-3 for those.
- **fg-3 on hover-2** is 4.38:1, under 4.5:1. No component sets fg-3 text on hover-2, and the
  contrast test lists the pair as never-text.
- **Control borders.** line-2 is 1.46:1 on surface, under the 3:1 a border needs when it alone
  marks a control. Every input therefore has a visible label, and the Search field is marked by
  its magnifier (fg-3, 5.0:1) and its placeholder text.
- **The healthy dot.** The boards colour healthy dots and lag bars #17B26A, which the brief
  doesn't list. It is the token `--color-dot-ok`, decorative only, always beside text.
- **Shadows.** The brief allows shadows on popovers and dialogs only. Tooltip and Toast are ink
  with white text, which stands apart from paper without one.
- **Inset borders.** The boards draw tag and segmented borders with an inset `box-shadow`.
  Whiteout uses a 1px border inside the box (`box-sizing: border-box`) instead, so the
  no-shadow rule holds without exceptions.
- **The gallery** is a route only in dev builds (`import.meta.env.DEV`). `scripts/check-dist.mjs`
  fails a release build that contains any of it. Gallery components can show hover and focus
  without a mouse through `data-hover` and `data-focus` attributes.
- **Visual snapshots** are per platform. The committed baselines are Windows ones, approved by
  a person. CI runs on Linux, so it fails until Linux baselines are generated, reviewed and
  committed (the failed run uploads them in `studio-test-results`).

## Consequences

- Two more runtime dependencies, both fonts. Their unicode ranges are copied into `fonts.css`;
  a Fontsource update that changes them needs `fonts.css` updated too, and the font test catches
  a glyph that moves.
- `tokens.ts` mirrors `tokens.css` by hand; a test fails when they differ.
- Revisit the fallback glyphs if a later Geist release adds arrows to the latin subsets.
