# 0019. Studio's visualisations

- Status: Proposed
- Date: 2026-12-02

## Context

Studio draws five pictures: the snapshot waterline, the file map, the receipt, column histograms
and client activity with a latency sparkline. The brief sets their behaviour and budgets; the
Studio v2 boards set their look. This records where building them needed a choice, where the brief
and the boards disagree, and the API fields the pictures needed so the browser never computes.

## Options

For drawing the file map, which must draw 5,000 cells in under 50 ms:

1. **SVG, one path per colour.** A handful of elements however many files there are.
2. **SVG, one rect per file.** Simplest markup, but 5,000 elements to create and lay out.
3. **Canvas above a measured cell count.** Fastest for very large maps, but a second renderer,
   with its own hit testing, colours read from tokens at run time and its own tests.

## Decision

Option 1. Measured with the gallery's FileMap bench, which `tests/e2e/viz.spec.ts` runs
(Chromium, dev build with StrictMode, median of 5): 5,000 cells take 28 ms alone and up to 41 ms
while other tests run, 10,000 take 41 ms, and 20,000, the most the API lists, take 65 ms. The
first version took 107 ms: it formatted a dozen numbers per cell and drew once at a guessed
width. Now every cell shares one relative path tail, and nothing is drawn until the width is known.

Elsewhere:

- **Brief over boards.** The pinned snapshot is accent, with the boards' ink chip for its label.
  The size map is a five-step accent ramp with small files outlined in warn, not the boards'
  three steps with yellow small files.
- **Dense waterlines.** Ticks closer than 4px merge into one, which the keyboard and screen
  readers meet as "N snapshots, A to B". 10,000 snapshots draw as buckets.
- **Receipt as text.** The CLI has no receipt layout yet. "Copy as text" uses aligned
  `key  value` lines (`receiptText.ts`); the CLI should print the same when it gets one.
- **Receipt sizes.** Compact follows the SQL inspector's receipt tab. Full adds the policy, and
  puts the files beside the details when it has at least 40rem, as a container query.
- **A file map inside a receipt** leaves out its own caption and table toggle (`bare`), since the
  receipt states the same numbers and has its own table. Its legend stays, so colour never
  carries meaning alone.
- **API additions**, so the browser draws and never derives: `Receipt.timing` (planning,
  metadata, scan and execution in ms), `Receipt.bytesFromCache`, `Receipt.rows`,
  `TableRead.committedAt` and `committedBy`, and `ClientActivity.p95Ms` for the latency sparkline.

## Consequences

- The file map is over budget past roughly 12,000 cells. The API lists up to 20,000 files before
  it samples, so a large table's map can take up to 65 ms. A canvas path is the next step if
  that matters in use; the comment on `FileMap` holds the numbers.
- Engine handlers must fill the new receipt and activity fields when they land.
- Visual snapshots allow 0.2% of pixels to differ. A short label change in a wide picture can
  fall inside that, so copy is also pinned by component tests.
