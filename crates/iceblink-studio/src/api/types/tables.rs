//! GET /tables/{ns}/{table} and its snapshots, files, columns and preview.

use serde::{Deserialize, Serialize};

use super::common::{Cell, Receipt, ResultColumn};
use super::scalars::{Int64, SafeInt, Timestamp, Uint64};

/// What an Iceberg commit did.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) enum SnapshotOperation {
    /// Added data files.
    Append,
    /// Rewrote files without changing data, such as a compaction.
    Replace,
    /// Replaced some data with new data.
    Overwrite,
    /// Removed data.
    Delete,
}

/// One snapshot: the waterline's ticks.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct Snapshot {
    pub(crate) id: Int64,
    pub(crate) sequence_number: Int64,
    pub(crate) parent_id: Option<Int64>,
    pub(crate) committed_at: Timestamp,
    pub(crate) operation: SnapshotOperation,
    /// The engine that committed it, such as `spark-etl`, when the summary says.
    pub(crate) committed_by: Option<String>,
    pub(crate) added_rows: Int64,
    pub(crate) removed_rows: Int64,
    pub(crate) added_files: SafeInt,
    pub(crate) removed_files: SafeInt,
}

/// A partition field: the column and its transform, such as `day(created_at)`.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct PartitionField {
    pub(crate) column: String,
    pub(crate) transform: String,
}

/// GET /tables/{ns}/{table}: the summary at the current snapshot.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct TableSummary {
    pub(crate) namespace: String,
    pub(crate) table: String,
    pub(crate) location: String,
    pub(crate) format_version: u8,
    /// Such as `parquet · zstd`.
    pub(crate) file_format: String,
    pub(crate) snapshot: Snapshot,
    pub(crate) files: SafeInt,
    pub(crate) rows: Int64,
    pub(crate) size_bytes: Uint64,
    pub(crate) partitioning: Vec<PartitionField>,
    pub(crate) sorted_by: Vec<String>,
    /// Data files under the small-file threshold (32 MB).
    pub(crate) small_files: SafeInt,
    pub(crate) delete_files: SafeInt,
}

/// GET /tables/{ns}/{table}/snapshots: newest first.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct SnapshotsResponse {
    pub(crate) snapshots: Vec<Snapshot>,
}

/// GET /tables/{ns}/{table}/files: one entry per data file, as parallel arrays.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct FilesResponse {
    pub(crate) snapshot_id: Int64,
    /// Every data file in the snapshot, though at most 20,000 are listed.
    pub(crate) total_files: SafeInt,
    /// True when the table has more than 20,000 files and these are an even sample.
    pub(crate) sampled: bool,
    pub(crate) size_bytes: Vec<SafeInt>,
    pub(crate) rows: Vec<SafeInt>,
    /// Each file's position in `partitions`.
    pub(crate) partition: Vec<u32>,
    /// Partition values, such as `created_at_day=2026-11-18`.
    pub(crate) partitions: Vec<String>,
}

/// A histogram over a bounded sample: bucket edges as text, and the count in each bucket.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct Histogram {
    /// One more edge than there are buckets.
    pub(crate) edges: Vec<String>,
    pub(crate) counts: Vec<SafeInt>,
}

/// A frequent value in the sample.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct TopValue {
    pub(crate) value: Option<String>,
    pub(crate) count: SafeInt,
    /// Share of the sample, from 0 to 1.
    pub(crate) share: f64,
}

/// One column's profile. Nulls, min and max come from file statistics; the rest from a sample.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct ColumnProfile {
    pub(crate) name: String,
    pub(crate) sql_type: String,
    pub(crate) nullable: bool,
    pub(crate) nulls: Int64,
    pub(crate) min: Option<String>,
    pub(crate) max: Option<String>,
    pub(crate) histogram: Option<Histogram>,
    pub(crate) top_values: Vec<TopValue>,
}

/// GET /tables/{ns}/{table}/columns: profiles, cached per snapshot.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct ColumnsResponse {
    pub(crate) snapshot_id: Int64,
    /// Rows in the sample behind histograms and top values.
    pub(crate) sample_rows: SafeInt,
    pub(crate) columns: Vec<ColumnProfile>,
}

/// GET /tables/{ns}/{table}/preview: the first 100 rows the caller's policy allows.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct PreviewResponse {
    pub(crate) snapshot_id: Int64,
    pub(crate) columns: Vec<ResultColumn>,
    pub(crate) rows: Vec<Vec<Cell>>,
    pub(crate) receipt: Receipt,
}
