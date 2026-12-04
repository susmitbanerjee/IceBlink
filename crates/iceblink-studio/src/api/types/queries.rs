//! GET /queries, GET /queries/{id}, POST /sql and its cancel.

use serde::{Deserialize, Serialize};

use super::common::{Cell, ClientKind, QueryStatus, QuerySummary, Receipt, ResultColumn};
use super::scalars::Int64;

/// How far back GET /queries looks.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) enum QueryRange {
    /// The last 15 minutes.
    #[serde(rename = "15m")]
    QuarterHour,
    /// The last hour.
    #[serde(rename = "1h")]
    Hour,
    /// The last 24 hours.
    #[serde(rename = "24h")]
    Day,
    /// The last 7 days.
    #[serde(rename = "7d")]
    Week,
}

/// The query string of GET /queries. Every filter is optional.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct QueryFilters {
    /// How far back to look; without it, every query Iceblink still keeps.
    pub(crate) range: Option<QueryRange>,
    pub(crate) status: Option<QueryStatus>,
    pub(crate) client: Option<ClientKind>,
    pub(crate) principal: Option<String>,
    /// `namespace.table`.
    pub(crate) table: Option<String>,
    /// Only queries that ran at least this many milliseconds.
    pub(crate) min_ms: Option<u32>,
    /// Text the fingerprint or the principal contains, ignoring case. Fingerprints name their
    /// tables, so this finds tables too.
    pub(crate) search: Option<String>,
    /// From the previous page's `nextCursor`.
    pub(crate) cursor: Option<String>,
}

/// GET /queries: newest first, 50 at a time.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct QueryList {
    pub(crate) queries: Vec<QuerySummary>,
    /// Null on the last page.
    pub(crate) next_cursor: Option<String>,
    /// True for a caller who isn't an admin: the list holds only their own queries.
    pub(crate) own_only: bool,
    /// Every principal with a query in the range, whatever the other filters, for the principal
    /// filter's choices.
    pub(crate) principals: Vec<String>,
    /// Every table read in the range as `namespace.table`, whatever the other filters, for the
    /// table filter's choices.
    pub(crate) tables: Vec<String>,
}

/// GET /queries/{id}: one query, its SQL and its receipt. Someone else's query is 404 for a
/// caller who isn't an admin, so IDs can't be probed.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct QueryDetail {
    pub(crate) query: QuerySummary,
    /// The SQL as the caller sent it. Only its author and admins see it.
    pub(crate) sql: String,
    /// The client's `application_name`, such as `Metabase`, when it sent one.
    pub(crate) application_name: Option<String>,
    pub(crate) receipt: Receipt,
    /// Why it didn't finish, for a failed, refused, cancelled or timed-out query.
    pub(crate) error: Option<QueryError>,
}

/// Why a query didn't finish, as its client was told.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct QueryError {
    /// Such as `57014` for a statement timeout.
    pub(crate) sqlstate: String,
    pub(crate) message: String,
}

/// POST /sql.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct SqlRequest {
    pub(crate) sql: String,
    /// At most 10,000.
    pub(crate) max_rows: u32,
}

/// POST /sql: the rows, whether more were cut, and the receipt.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct SqlResult {
    pub(crate) query_id: String,
    pub(crate) columns: Vec<ResultColumn>,
    pub(crate) rows: Vec<Vec<Cell>>,
    /// True when the query matched more rows than `maxRows`.
    pub(crate) truncated: bool,
    /// Every matching row, when Iceblink knows it.
    pub(crate) total_rows: Option<Int64>,
    pub(crate) receipt: Receipt,
}

/// POST /sql/{queryId}/cancel.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct CancelResult {
    pub(crate) query_id: String,
    /// False when the query had already finished.
    pub(crate) cancelled: bool,
}
