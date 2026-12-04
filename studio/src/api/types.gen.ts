// Generated from crates/iceblink-studio/src/api by its tests. Don't edit it: change the
// Rust types, run UPDATE_GOLDEN=1 cargo nextest run -p iceblink-studio,
// and review the diff.

/**
 * A 64-bit integer, such as a row count or a snapshot ID, as a decimal string.
 */
export type Int64 = string;

/**
 * An unsigned 64-bit integer, such as a byte count that can pass 2^53, as a decimal string.
 */
export type Uint64 = string;

/**
 * A count that never passes 2^53, such as one file's size or rows, as a JSON number.
 */
export type SafeInt = number;

/**
 * An exact decimal, such as `1249.00` or `-0.5`, as a string. Never a float.
 */
export type Decimal = string;

/**
 * An instant as an RFC 3339 string with an offset, such as `2026-11-18T13:57:52.123+05:30`.
 */
export type Timestamp = string;

/**
 * The body of every failed API request.
 */
export type ErrorBody = { error: ErrorDetail, };

/**
 * What went wrong, why, and what to do next.
 */
export type ErrorDetail = { code: ErrorCode,
/**
 * What happened, for a person. Never internals.
 */
message: string,
/**
 * What to do next.
 */
fix: string,
/**
 * Finds this failure in Iceblink's log.
 */
requestId: string, };

/**
 * What kind of failure, with the HTTP status it answers with.
 */
export type ErrorCode = "bad_request" | "not_signed_in" | "wrong_credentials" | "forbidden" | "cross_site" | "not_found" | "method_not_allowed" | "timeout" | "too_large" | "too_many_attempts" | "internal";

/**
 * GET /version: which iceblink is running.
 */
export type VersionResponse = {
/**
 * The iceblink version, such as `0.1.0`.
 */
version: string, };

/**
 * POST /session: the same user name and password as for Postgres.
 */
export type SignInRequest = { user: string, password: string, };

/**
 * The signed-in principal and how long the session has left.
 */
export type SessionResponse = { user: string,
/**
 * Seconds until the session ends however active it is (12 hours after sign-in).
 */
expiresInSeconds: number,
/**
 * Seconds of inactivity that end the session (30 minutes).
 */
idleTimeoutSeconds: number, };

/**
 * The kind of client a query came from, as the overview charts group them.
 */
export type ClientKind = "psql" | "bi" | "agents" | "slack" | "studio";

/**
 * How a query ended, or that it is still running.
 */
export type QueryStatus = "running" | "ok" | "failed" | "cancelled" | "timeout" | "refused";

/**
 * A table by namespace and name.
 */
export type TableRef = { namespace: string, table: string, };

/**
 * One query in a list: who, from where, how it went, and what it cost.
 */
export type QuerySummary = { id: string, principal: string, client: ClientKind,
/**
 * The statement's fingerprint: literals replaced, so it never shows row data.
 */
fingerprint: string,
/**
 * The tables it read, or tried to: a refused query names the tables it asked for.
 */
tables: Array<TableRef>, status: QueryStatus, startedAt: Timestamp, elapsedMs: number, rows: Int64, filesRead: SafeInt, bytesRead: Uint64, };

/**
 * What a query read from one table: the snapshot, and which of its files.
 */
export type TableRead = { namespace: string, table: string, snapshotId: Int64,
/**
 * When the snapshot was committed.
 */
committedAt: Timestamp,
/**
 * The engine that committed it, such as `spark-etl`, when the snapshot summary says.
 */
committedBy: string | null, filesRead: SafeInt, filesTotal: SafeInt, bytesRead: Uint64,
/**
 * Positions in the table's `/files` arrays of the files read, for the file map.
 */
fileIndexes: Array<number>, };

/**
 * Where a query's time went, in milliseconds. The parts add up to the receipt's `elapsedMs`.
 */
export type Timing = {
/**
 * Parsing, policy and planning the scan.
 */
planningMs: number,
/**
 * Reading manifest lists and manifests.
 */
metadataMs: number,
/**
 * Reading data files from storage or cache.
 */
scanMs: number,
/**
 * Joins, aggregates and sending rows.
 */
executionMs: number, };

/**
 * A query's receipt: every snapshot, file and byte it read, and the policy that applied.
 */
export type Receipt = { tables: Array<TableRead>,
/**
 * Bytes read from object storage.
 */
bytesRead: Uint64,
/**
 * Bytes served from Iceblink's cache instead.
 */
bytesFromCache: Uint64,
/**
 * Rows the query returned.
 */
rows: Int64, elapsedMs: number, timing: Timing,
/**
 * The policy rules that shaped the answer, in words, such as a row filter.
 */
policies: Array<string>, };

/**
 * A result column: its name and its SQL type.
 */
export type ResultColumn = { name: string,
/**
 * The SQL type, such as `bigint` or `numeric(12,2)`.
 */
sqlType: string, };

/**
 * One value in a result row. bigint, numeric and timestamp values are text; floats are numbers.
 */
export type Cell = null | boolean | number | string;

/**
 * How far back the overview looks.
 */
export type OverviewWindow = "1h" | "24h";

/**
 * The query string of GET /overview.
 */
export type OverviewQuery = { window: OverviewWindow, };

/**
 * GET /overview.
 */
export type OverviewResponse = { instance: InstanceSummary, window: OverviewWindow, metrics: OverviewMetrics, freshTables: Array<TableFreshness>, activityByClient: Array<ClientActivity>, recentQueries: Array<QuerySummary>, };

/**
 * Which Iceblink this is and what it reads.
 */
export type InstanceSummary = {
/**
 * Such as `acme-prod`.
 */
name: string, host: string,
/**
 * The catalog in words, such as `AWS Glue`.
 */
catalog: string, region: string | null, version: string, uptimeSeconds: number, };

/**
 * The metric strip.
 */
export type OverviewMetrics = { queries: Int64,
/**
 * Change against the window before, in percent; null when there is nothing to compare.
 */
queriesChangePercent: number | null,
/**
 * Queries a minute, averaged over the window.
 */
queriesPerMinute: number, p50Ms: number, p95Ms: number, freshnessLagSeconds: number, tablesCurrent: number, tablesTotal: number, bytesRead: Uint64,
/**
 * Always zero: Iceblink never copies data. Shown because it is the point.
 */
bytesCopied: Uint64,
/**
 * Table metadata lookups answered from memory, in percent; null before the first lookup.
 * Iceblink keeps metadata in memory only until the disk cache arrives in v0.3.
 */
metadataCacheHitPercent: number | null, };

/**
 * How far a table's current snapshot is behind its latest commit.
 */
export type TableFreshness = { namespace: string, table: string, snapshotId: Int64,
/**
 * When the current snapshot was committed.
 */
committedAt: Timestamp, lagSeconds: number, };

/**
 * Queries started in one bucket of the window, by client.
 */
export type ClientActivity = { start: Timestamp, psql: number, bi: number, agents: number, slack: number,
/**
 * The 95th-percentile query time in the bucket, for the latency sparkline; null when empty.
 */
p95Ms: number | null, };

/**
 * GET /catalog: every namespace and table the caller may see.
 */
export type CatalogResponse = {
/**
 * The catalog's name in SQL, such as `glue`.
 */
catalog: string, region: string | null, namespaces: Array<NamespaceNode>, };

/**
 * One namespace and its tables.
 */
export type NamespaceNode = { name: string, tables: Array<TableNode>, };

/**
 * One table in the tree.
 */
export type TableNode = { name: string,
/**
 * Null for a table with no snapshot yet.
 */
snapshotId: Int64 | null, smallFiles: SafeInt, };

/**
 * What an Iceberg commit did.
 */
export type SnapshotOperation = "append" | "replace" | "overwrite" | "delete";

/**
 * One snapshot: the waterline's ticks.
 */
export type Snapshot = { id: Int64, sequenceNumber: Int64, parentId: Int64 | null, committedAt: Timestamp, operation: SnapshotOperation,
/**
 * The engine that committed it, such as `spark-etl`, when the summary says.
 */
committedBy: string | null, addedRows: Int64, removedRows: Int64, addedFiles: SafeInt, removedFiles: SafeInt, };

/**
 * A partition field: the column and its transform, such as `day(created_at)`.
 */
export type PartitionField = { column: string, transform: string, };

/**
 * GET /tables/{ns}/{table}: the summary at the current snapshot.
 */
export type TableSummary = { namespace: string, table: string, location: string, formatVersion: number,
/**
 * Such as `parquet · zstd`.
 */
fileFormat: string, snapshot: Snapshot, files: SafeInt, rows: Int64, sizeBytes: Uint64, partitioning: Array<PartitionField>, sortedBy: Array<string>,
/**
 * Data files under the small-file threshold (32 MB).
 */
smallFiles: SafeInt, deleteFiles: SafeInt, };

/**
 * GET /tables/{ns}/{table}/snapshots: newest first.
 */
export type SnapshotsResponse = { snapshots: Array<Snapshot>, };

/**
 * GET /tables/{ns}/{table}/files: one entry per data file, as parallel arrays.
 */
export type FilesResponse = { snapshotId: Int64,
/**
 * Every data file in the snapshot, though at most 20,000 are listed.
 */
totalFiles: SafeInt,
/**
 * True when the table has more than 20,000 files and these are an even sample.
 */
sampled: boolean, sizeBytes: Array<SafeInt>, rows: Array<SafeInt>,
/**
 * Each file's position in `partitions`.
 */
partition: Array<number>,
/**
 * Partition values, such as `created_at_day=2026-11-18`.
 */
partitions: Array<string>, };

/**
 * A histogram over a bounded sample: bucket edges as text, and the count in each bucket.
 */
export type Histogram = {
/**
 * One more edge than there are buckets.
 */
edges: Array<string>, counts: Array<SafeInt>, };

/**
 * A frequent value in the sample.
 */
export type TopValue = { value: string | null, count: SafeInt,
/**
 * Share of the sample, from 0 to 1.
 */
share: number, };

/**
 * One column's profile. Nulls, min and max come from file statistics; the rest from a sample.
 */
export type ColumnProfile = { name: string, sqlType: string, nullable: boolean, nulls: Int64, min: string | null, max: string | null, histogram: Histogram | null, topValues: Array<TopValue>, };

/**
 * GET /tables/{ns}/{table}/columns: profiles, cached per snapshot.
 */
export type ColumnsResponse = { snapshotId: Int64,
/**
 * Rows in the sample behind histograms and top values.
 */
sampleRows: SafeInt, columns: Array<ColumnProfile>, };

/**
 * GET /tables/{ns}/{table}/preview: the first 100 rows the caller's policy allows.
 */
export type PreviewResponse = { snapshotId: Int64, columns: Array<ResultColumn>, rows: Array<Array<Cell>>, receipt: Receipt, };

/**
 * How far back GET /queries looks.
 */
export type QueryRange = "15m" | "1h" | "24h" | "7d";

/**
 * The query string of GET /queries. Every filter is optional.
 */
export type QueryFilters = {
/**
 * How far back to look; without it, every query Iceblink still keeps.
 */
range: QueryRange | null, status: QueryStatus | null, client: ClientKind | null, principal: string | null,
/**
 * `namespace.table`.
 */
table: string | null,
/**
 * Only queries that ran at least this many milliseconds.
 */
minMs: number | null,
/**
 * Text the fingerprint or the principal contains, ignoring case. Fingerprints name their
 * tables, so this finds tables too.
 */
search: string | null,
/**
 * From the previous page's `nextCursor`.
 */
cursor: string | null, };

/**
 * GET /queries: newest first, 50 at a time.
 */
export type QueryList = { queries: Array<QuerySummary>,
/**
 * Null on the last page.
 */
nextCursor: string | null,
/**
 * True for a caller who isn't an admin: the list holds only their own queries.
 */
ownOnly: boolean,
/**
 * Every principal with a query in the range, whatever the other filters, for the principal
 * filter's choices.
 */
principals: Array<string>,
/**
 * Every table read in the range as `namespace.table`, whatever the other filters, for the
 * table filter's choices.
 */
tables: Array<string>, };

/**
 * GET /queries/{id}: one query, its SQL and its receipt. Someone else's query is 404 for a
 * caller who isn't an admin, so IDs can't be probed.
 */
export type QueryDetail = { query: QuerySummary,
/**
 * The SQL as the caller sent it. Only its author and admins see it.
 */
sql: string,
/**
 * The client's `application_name`, such as `Metabase`, when it sent one.
 */
applicationName: string | null, receipt: Receipt,
/**
 * Why it didn't finish, for a failed, refused, cancelled or timed-out query.
 */
error: QueryError | null, };

/**
 * Why a query didn't finish, as its client was told.
 */
export type QueryError = {
/**
 * Such as `57014` for a statement timeout.
 */
sqlstate: string, message: string, };

/**
 * POST /sql.
 */
export type SqlRequest = { sql: string,
/**
 * At most 10,000.
 */
maxRows: number, };

/**
 * POST /sql: the rows, whether more were cut, and the receipt.
 */
export type SqlResult = { queryId: string, columns: Array<ResultColumn>, rows: Array<Array<Cell>>,
/**
 * True when the query matched more rows than `maxRows`.
 */
truncated: boolean,
/**
 * Every matching row, when Iceblink knows it.
 */
totalRows: Int64 | null, receipt: Receipt, };

/**
 * POST /sql/{queryId}/cancel.
 */
export type CancelResult = { queryId: string,
/**
 * False when the query had already finished.
 */
cancelled: boolean, };

/**
 * A notebook in the list.
 */
export type NotebookSummary = { id: string, title: string, updatedAt: Timestamp, };

/**
 * GET /notebooks: the caller's own notebooks, from `_iceblink/notebooks/`.
 */
export type NotebookList = { notebooks: Array<NotebookSummary>, };

/**
 * One SQL cell.
 */
export type NotebookCell = { id: string, sql: string, };

/**
 * GET /notebooks/{id}.
 */
export type Notebook = { id: string, title: string, cells: Array<NotebookCell>, updatedAt: Timestamp, };

/**
 * PUT /notebooks/{id}: the whole notebook, replacing what was saved.
 */
export type NotebookSave = { title: string, cells: Array<NotebookCell>, };

/**
 * What kind of principal a grant belongs to.
 */
export type PrincipalKind = "user" | "role" | "service" | "agent" | "slack";

/**
 * One principal's access to one table.
 */
export type Grant = { principal: string, kind: PrincipalKind, table: TableRef,
/**
 * The row filter in words, such as `tenant_id = caller's tenant`; null for all rows.
 */
rowFilter: string | null, maskedColumns: Array<string>, };

/**
 * GET /access: the policy matrix.
 */
export type AccessMatrix = { grants: Array<Grant>,
/**
 * Whether the caller may test as another principal (admins only).
 */
canTestAs: boolean, };

/**
 * POST /access/test: run the policy for `principal` against `sql`, without reading data.
 */
export type AccessTest = { principal: string, sql: string, };

/**
 * What the policy would do.
 */
export type AccessTestResult = { principal: string, allowed: boolean,
/**
 * Why, in words, naming the grant or the missing one.
 */
reason: string, rowFilters: Array<string>, maskedColumns: Array<string>, };

/**
 * How one kind of client connects.
 */
export type ConnectionDetails = { client: ClientKind,
/**
 * Such as `psql` or `Metabase`.
 */
title: string, host: string, port: number, database: string,
/**
 * A ready-to-paste command or URL, without a password.
 */
snippet: string, };

/**
 * GET /connect.
 */
export type ConnectInfo = { clients: Array<ConnectionDetails>, };
