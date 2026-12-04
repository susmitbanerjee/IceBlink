//! Shapes shared by several endpoints: who ran a query, how it went, what it read.

use serde::{Deserialize, Serialize};

use super::scalars::{Int64, SafeInt, Timestamp, Uint64};

/// The kind of client a query came from, as the overview charts group them.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) enum ClientKind {
    /// psql, JDBC, Python and other Postgres drivers.
    Psql,
    /// A BI tool such as Metabase or Superset.
    Bi,
    /// An MCP agent.
    Agents,
    /// The Slack app.
    Slack,
    /// Studio itself.
    Studio,
}

/// How a query ended, or that it is still running.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) enum QueryStatus {
    /// Still running.
    Running,
    /// Finished and returned its rows.
    Ok,
    /// Failed with an error.
    Failed,
    /// Cancelled by its caller.
    Cancelled,
    /// Stopped at the statement timeout.
    Timeout,
    /// Refused by policy before it read anything.
    Refused,
}

/// A table by namespace and name.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct TableRef {
    pub(crate) namespace: String,
    pub(crate) table: String,
}

/// One query in a list: who, from where, how it went, and what it cost.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct QuerySummary {
    pub(crate) id: String,
    pub(crate) principal: String,
    pub(crate) client: ClientKind,
    /// The statement's fingerprint: literals replaced, so it never shows row data.
    pub(crate) fingerprint: String,
    /// The tables it read, or tried to: a refused query names the tables it asked for.
    pub(crate) tables: Vec<TableRef>,
    pub(crate) status: QueryStatus,
    pub(crate) started_at: Timestamp,
    pub(crate) elapsed_ms: f64,
    pub(crate) rows: Int64,
    pub(crate) files_read: SafeInt,
    pub(crate) bytes_read: Uint64,
}

/// What a query read from one table: the snapshot, and which of its files.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct TableRead {
    pub(crate) namespace: String,
    pub(crate) table: String,
    pub(crate) snapshot_id: Int64,
    /// When the snapshot was committed.
    pub(crate) committed_at: Timestamp,
    /// The engine that committed it, such as `spark-etl`, when the snapshot summary says.
    pub(crate) committed_by: Option<String>,
    pub(crate) files_read: SafeInt,
    pub(crate) files_total: SafeInt,
    pub(crate) bytes_read: Uint64,
    /// Positions in the table's `/files` arrays of the files read, for the file map.
    pub(crate) file_indexes: Vec<u32>,
}

/// Where a query's time went, in milliseconds. The parts add up to the receipt's `elapsedMs`.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct Timing {
    /// Parsing, policy and planning the scan.
    pub(crate) planning_ms: f64,
    /// Reading manifest lists and manifests.
    pub(crate) metadata_ms: f64,
    /// Reading data files from storage or cache.
    pub(crate) scan_ms: f64,
    /// Joins, aggregates and sending rows.
    pub(crate) execution_ms: f64,
}

/// A query's receipt: every snapshot, file and byte it read, and the policy that applied.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct Receipt {
    pub(crate) tables: Vec<TableRead>,
    /// Bytes read from object storage.
    pub(crate) bytes_read: Uint64,
    /// Bytes served from Iceblink's cache instead.
    pub(crate) bytes_from_cache: Uint64,
    /// Rows the query returned.
    pub(crate) rows: Int64,
    pub(crate) elapsed_ms: f64,
    pub(crate) timing: Timing,
    /// The policy rules that shaped the answer, in words, such as a row filter.
    pub(crate) policies: Vec<String>,
}

/// A result column: its name and its SQL type.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct ResultColumn {
    pub(crate) name: String,
    /// The SQL type, such as `bigint` or `numeric(12,2)`.
    pub(crate) sql_type: String,
}

/// One value in a result row. bigint, numeric and timestamp values are text; floats are numbers.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) enum Cell {
    /// SQL NULL.
    Null,
    /// A boolean.
    Bool(bool),
    /// A float or a small integer type.
    Number(f64),
    /// Everything else, as Postgres would print it.
    Text(String),
}
