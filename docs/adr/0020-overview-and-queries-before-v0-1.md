# 0020. Overview and Queries before v0.1 exists

- Status: Accepted
- Date: 2026-12-02

## Context

The Overview and Queries prompt starts from v0.1: `iceblink.queries` with receipts,
`iceblink.tables` and password sign-in. None of them exist yet (version `0.1.0-dev`):

- **No query log.** A finished statement only closes its tracing span
  (`iceblink-pg/src/statement.rs`). Nothing keeps it for later. Nothing records the principal,
  the client's `application_name`, the SQL, timings or the indexes of the files read, either.
  `ScanReceipt` counts files but doesn't name them.
- **No system tables.** There is no `iceblink` schema, so nothing to read "through a session
  carrying that principal's policy".
- **No sign-in.** Studio's provider is `NoUsers` (ADR 0018), so nobody can sign in to a running
  iceblink, and psql connections carry no checked principal. There is no policy path, and no
  admin flag (that arrives in v0.2).
- **No snapshot watcher**, which `iceblink.tables`' lag needs (README, ADR 0006).
- The boards aren't in `studio/design/boards/`. They are on the Studio v2 design canvas
  (`Studio2-Overview`, `Studio2-Queries`), which S4 compared against too.

The prompt's server tests, privacy rules, lab test and "running on a real iceblink" all depend on
those pieces. The screens don't: FixtureApi and the generated types already run them on fixtures.

## Options

1. **Build v0.1 first, then this prompt as written.** v0.1 is three pieces of work, each its own PR:
   - a query log with system tables: a bounded in-memory log of finished statements, exposed as
     `iceblink.queries`, with the receipt and the indexes of the files read;
   - `iceblink.tables`, fed by the snapshot watcher;
   - SCRAM verifiers in `iceblink.toml`, shared by psql and Studio.

   This is cleanest, but the screens wait for all three.
2. **Split this prompt: the screens now, the server once v0.1 lands.** Now:
   - the contract changes (time range, minimum duration and fingerprint filters; SQLSTATE,
     application name and file indexes in the detail);
   - both screens on fixtures;
   - their UI tests, axe checks, visual snapshots and board comparison.

   The handlers, server tests and lab test follow after v0.1. Nothing waits, but this prompt's
   acceptance is only half met until then.
3. **Build a minimum of v0.1 inside this prompt.** The handlers would read an in-memory log
   directly, behind a stand-in sign-in. It meets the acceptance soonest, but:
   - it skips "reads system tables through the principal's policy";
   - it settles v0.1's design (log size, retention, SCRAM config) inside a UI task;
   - it means thousands of changed lines against the 400-line guide.

## Decision

Option 2, with option 1's three pieces as the next engine work. The screens are needed whichever
way v0.1 goes, and they can be finished and reviewed on fixtures now. Signed off by the project
owner on 2026-12-02.

Building the screens needed these choices:

- **Brief over boards.**
  - Overview leaves out the board's "Needs attention" card, and Queries its queries-per-minute
    chart, Export button, Live tag and "Open in SQL": the brief doesn't list them, and no
    endpoint holds their data.
  - The metric strip shows the brief's four numbers: queries a minute, p95 with p50, bytes from
    storage, and metadata cache hits ("in memory; the disk cache arrives in v0.3"). Only the
    first two have the per-hour data a sparkline needs.
  - Fresh tables show the commit time and a lag tag (Current under 30 s, Behind under 5 minutes,
    Stale beyond, each with the time) in place of the board's bar.
  - The table and duration filters join the board's three, as native selects drawn as the
    board's menu buttons.
- **The URL holds the view**: `range`, `client`, `status`, `principal`, `table`, `min`, `q` and
  the open `query`. Typing in the search replaces the history entry; every other change adds
  one, so Back undoes it.
- **Narrow screens.** Below 640px the query list keeps its width and scrolls sideways, and the
  Overview's fresh tables drop the commit time before anything else.
- **API additions**: `QueryFilters.range`, `minMs` and `search`; `QueryList.ownOnly`,
  `principals` and `tables`; `QuerySummary.tables`; `QueryDetail.applicationName`, and
  `error` as a SQLSTATE and message; `OverviewMetrics.queriesPerMinute` and
  `metadataCacheHitPercent`; `TableFreshness.committedAt`.

## Consequences

- Until v0.1, Overview and Queries show fixture data in dev and the gallery. A built iceblink still
  can't be signed in to, as today.
- The fixtures become the handlers' contract tests, so the engine work has a target.
- Revisit when the query log lands: wire the handlers, then add the server tests (numbers match the
  queries run, filters and cursor pages, 404 for someone else's query, 401 without a session) and
  the lab test.
