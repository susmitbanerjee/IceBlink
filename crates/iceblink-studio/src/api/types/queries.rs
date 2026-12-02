//! GET /queries, GET /queries/{id}, POST /sql and its cancel.

use serde::{Deserialize, Serialize};

use super::common::{Cell, ClientKind, QueryStatus, QuerySummary, Receipt, ResultColumn};
use super::scalars::Int64;

/// The query string of GET /queries. Every filter is optional.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct QueryFilters {
    pub(crate) status: Option<QueryStatus>,
    pub(crate) client: Option<ClientKind>,
    pub(crate) principal: Option<String>,
    /// `namespace.table`.
    pub(crate) table: Option<String>,
    /// From the previous page's `nextCursor`.
    pub(crate) cursor: Option<String>,
}

/// GET /queries: newest first, a page at a time.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct QueryList {
    pub(crate) queries: Vec<QuerySummary>,
    /// Null on the last page.
    pub(crate) next_cursor: Option<String>,
}

/// GET /queries/{id}: one query and its receipt.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct QueryDetail {
    pub(crate) query: QuerySummary,
    /// The SQL as the caller sent it. Only its author and admins see it.
    pub(crate) sql: String,
    pub(crate) receipt: Receipt,
    /// What went wrong, for a failed, refused or timed-out query.
    pub(crate) error: Option<String>,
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
