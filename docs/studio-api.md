# Studio API

Studio's own API, under `/studio/api/v1`: versioned, internal to Studio, and not a public API.
The Rust types are in `crates/iceblink-studio/src/api/types/`; the TypeScript in
`studio/src/api/types.gen.ts` is generated from them, and CI fails if the two differ. Shapes are
fixed now; each screen's work adds its handler.

## Endpoints

| Method and path | Answers |
|---|---|
| `GET /version` | `VersionResponse`: the running iceblink version; no sign-in needed. |
| `POST /session` | `SignInRequest` → `SessionResponse`, and the session cookie. |
| `GET /session` | `SessionResponse`: who is signed in and for how long. |
| `DELETE /session` | 204: signs out, on the server and in the browser. |
| `GET /overview?window=1h\|24h` | `OverviewResponse`: queries a minute, p50 and p95, bytes read, metadata cache hits, fresh tables with their commit times, activity by client in 24 buckets, the 10 newest queries. |
| `GET /catalog` | `CatalogResponse`: namespaces and tables for the tree. |
| `GET /tables/{ns}/{table}` | `TableSummary`: snapshot, commit, files, rows, size, partitioning, small files. |
| `GET /tables/{ns}/{table}/snapshots` | `SnapshotsResponse`: the snapshot list for the waterline, newest first. |
| `GET /tables/{ns}/{table}/files` | `FilesResponse`: size, rows and partition per file as parallel arrays; 20,000 at most, `sampled` above that. |
| `GET /tables/{ns}/{table}/columns` | `ColumnsResponse`: type, nulls, min, max; histogram and top values from a bounded sample, cached per snapshot. |
| `GET /tables/{ns}/{table}/preview` | `PreviewResponse`: the first 100 rows the caller's policy allows. |
| `GET /queries?range&status&client&principal&table&minMs&search&cursor` | `QueryList`: 50 queries, newest first; `search` matches the fingerprint or principal. Says when the list holds only the caller's own queries, and lists the range's principals and tables for the filter menus. |
| `GET /queries/{id}` | `QueryDetail`: the query, its SQL, its client's application name, its receipt with the indexes of the files it read, and its SQLSTATE and message if it didn't finish. |
| `POST /sql` | `SqlRequest` (`maxRows` at most 10,000) → `SqlResult`: columns, rows, truncated, receipt, query ID. |
| `POST /sql/{queryId}/cancel` | `CancelResult`: whether it was still running. |
| `GET /notebooks` | `NotebookList`: the caller's own notebooks, from `_iceblink/notebooks/`. |
| `GET /notebooks/{id}` | `Notebook`. |
| `PUT /notebooks/{id}` | `NotebookSave` → `Notebook`: replaces it. |
| `DELETE /notebooks/{id}` | 204. |
| `GET /access` | `AccessMatrix`: the policy matrix, and whether the caller may test as others. |
| `POST /access/test` | `AccessTest` → `AccessTestResult`: the policy for a principal and SQL, admins only. |
| `GET /connect` | `ConnectInfo`: connection details for each kind of client. |

## Encoding

- bigint and decimal values are strings (`Int64`, `Decimal`); floats are numbers.
- Timestamps are RFC 3339 strings with an offset (`Timestamp`).
- Byte counts are strings (`Uint64`), since they can pass 2^53; counts that can't are numbers
  (`SafeInt`).
- Field names are camelCase. Every answer carries `Cache-Control: no-store`.

## Errors

Every failure answers `{ "error": { "code", "message", "fix", "requestId" } }` with an honest
status: 400 `bad_request`, 401 `not_signed_in` or `wrong_credentials`, 403 `forbidden` or
`cross_site`, 404 `not_found`, 405 `method_not_allowed`, 408 `timeout`, 413 `too_large`, 429
`too_many_attempts`, 500 `internal`. The message never carries internals; the request ID finds
the details in iceblink's log.

## Who sees which queries

Admins see every query; everyone else sees only their own. Someone else's query ID answers 404,
not 403, so IDs can't be probed. The admin flag arrives with principals in config (v0.2); until
then the only user is the admin.

## Sign-in and sessions

- Sign in with the Postgres user name and password, checked by the AuthProvider (v0.1: the SCRAM
  verifiers in iceblink.toml; until then nobody can sign in).
- A session is a 256-bit ID from the operating system's generator, kept in memory with the
  principal; it ends after 30 minutes idle or 12 hours, or at sign-out, and on restart.
- The cookie `iceblink_session` is HttpOnly, SameSite=Strict, Path=/studio, and Secure under TLS.
- Every request that isn't GET or HEAD needs `X-Iceblink-Request: 1` and Studio's own Origin,
  or it gets 403.
- Five failed sign-ins a minute per address or user name, then 429; a failure always reads
  "Wrong user name or password". Every data endpoint takes an `AuthedPrincipal`, which only a
  live session yields; one that doesn't won't compile.
