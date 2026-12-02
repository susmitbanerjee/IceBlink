# 0018. Studio's API contract, sign-in and sessions

- Status: Proposed
- Date: 2026-12-02

## Context

The screens need a stable API contract before their handlers exist, and sign-in before v0.1's
password verifiers exist. The brief fixes most of the design; this records where building it
needed choices the brief doesn't make, or departs from it.

## Options

For "no handler compiles without AuthedPrincipal":

1. **A typed route builder.** `ApiRoutes::get` and friends accept a handler only when axum
   describes its arguments as `(M, AuthedPrincipal, …)`: the principal first. A sealed trait on
   those tuples enforces it at compile time; trybuild proves the refusals.
2. **Hide data access behind the principal only.** Sound, but nothing reads data yet, so there
   is nothing to hide, and a handler could still be written without a principal.

For keeping fixtures type-checked when they are JSON:

1. **Generate a typed module** (`scripts/fixtures.mjs` → `src/fixtures/fixtures.gen.ts`), each
   fixture declared with its generated type, so tsc checks it; `--check` fails when stale.
2. **Import the JSON directly.** TypeScript widens JSON string literals, so unions such as
   `"ok" | "failed"` would never check.

## Decision

Option 1 in both cases, and:

- **GET /version needs no sign-in.** It reads no data, and the sign-in page shows the version.
  Every other endpoint that reads data goes through `ApiRoutes`.
- **405 joins the brief's status list**, for a wrong method on a real endpoint, in the same
  error body.
- **The 6th attempt is refused even with the right password.** The limit counts failures per
  address and per user name over a sliding minute; once five have failed, the password isn't
  checked until the minute passes.
- **Until v0.1, `NoUsers` is the provider**, so nobody can sign in to a running iceblink; Studio
  logs a warning at startup. The AuthProvider seam takes v0.1's SCRAM verifier unchanged.
- **Sessions live in memory** and end when iceblink restarts.
- **CI regenerates the TypeScript** through the Rust test that writes `types.gen.ts`: it fails on
  any diff in the `test` job. The Studio job runs `fixtures.mjs --check`.
- **New dependencies:** `getrandom` 0.4 (MIT or Apache-2.0, already in the tree) for session
  IDs; `trybuild` 1 (dev only, MIT or Apache-2.0) for the compile-fail tests; `serde_json` (dev
  only, already in the tree) for round-trip tests.

## Consequences

- Each screen adds its handler with `ApiRoutes`, its fixture-backed contract test already exists,
  and FixtureApi keeps dev working before the engine has the data.
- trybuild's expected errors (`tests/ui/*.stderr`) follow the pinned toolchain; a Rust upgrade
  may need `TRYBUILD=overwrite` and a review of the new messages.
- Once iceblink-lab can answer these endpoints, a script should record real responses over the
  hand-written fixtures.
