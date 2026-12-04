//! GET /overview?window=1h|24h: the instance at a glance.

use serde::{Deserialize, Serialize};

use super::common::QuerySummary;
use super::scalars::{Int64, Timestamp, Uint64};

/// How far back the overview looks.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) enum OverviewWindow {
    /// The last hour.
    #[serde(rename = "1h")]
    Hour,
    /// The last 24 hours.
    #[serde(rename = "24h")]
    Day,
}

/// The query string of GET /overview.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct OverviewQuery {
    pub(crate) window: OverviewWindow,
}

/// GET /overview.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct OverviewResponse {
    pub(crate) instance: InstanceSummary,
    pub(crate) window: OverviewWindow,
    pub(crate) metrics: OverviewMetrics,
    pub(crate) fresh_tables: Vec<TableFreshness>,
    pub(crate) activity_by_client: Vec<ClientActivity>,
    pub(crate) recent_queries: Vec<QuerySummary>,
}

/// Which Iceblink this is and what it reads.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct InstanceSummary {
    /// Such as `acme-prod`.
    pub(crate) name: String,
    pub(crate) host: String,
    /// The catalog in words, such as `AWS Glue`.
    pub(crate) catalog: String,
    pub(crate) region: Option<String>,
    pub(crate) version: String,
    pub(crate) uptime_seconds: u32,
}

/// The metric strip.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct OverviewMetrics {
    pub(crate) queries: Int64,
    /// Change against the window before, in percent; null when there is nothing to compare.
    pub(crate) queries_change_percent: Option<f64>,
    /// Queries a minute, averaged over the window.
    pub(crate) queries_per_minute: f64,
    pub(crate) p50_ms: f64,
    pub(crate) p95_ms: f64,
    pub(crate) freshness_lag_seconds: f64,
    pub(crate) tables_current: u32,
    pub(crate) tables_total: u32,
    pub(crate) bytes_read: Uint64,
    /// Always zero: Iceblink never copies data. Shown because it is the point.
    pub(crate) bytes_copied: Uint64,
    /// Table metadata lookups answered from memory, in percent; null before the first lookup.
    /// Iceblink keeps metadata in memory only until the disk cache arrives in v0.3.
    pub(crate) metadata_cache_hit_percent: Option<f64>,
}

/// How far a table's current snapshot is behind its latest commit.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct TableFreshness {
    pub(crate) namespace: String,
    pub(crate) table: String,
    pub(crate) snapshot_id: Int64,
    /// When the current snapshot was committed.
    pub(crate) committed_at: Timestamp,
    pub(crate) lag_seconds: f64,
}

/// Queries started in one bucket of the window, by client.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct ClientActivity {
    pub(crate) start: Timestamp,
    pub(crate) psql: u32,
    pub(crate) bi: u32,
    pub(crate) agents: u32,
    pub(crate) slack: u32,
    /// The 95th-percentile query time in the bucket, for the latency sparkline; null when empty.
    pub(crate) p95_ms: Option<f64>,
}
