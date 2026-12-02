//! GET /catalog: namespaces and tables for the tree.

use serde::{Deserialize, Serialize};

use super::scalars::{Int64, SafeInt};

/// GET /catalog: every namespace and table the caller may see.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct CatalogResponse {
    /// The catalog's name in SQL, such as `glue`.
    pub(crate) catalog: String,
    pub(crate) region: Option<String>,
    pub(crate) namespaces: Vec<NamespaceNode>,
}

/// One namespace and its tables.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct NamespaceNode {
    pub(crate) name: String,
    pub(crate) tables: Vec<TableNode>,
}

/// One table in the tree.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct TableNode {
    pub(crate) name: String,
    /// Null for a table with no snapshot yet.
    pub(crate) snapshot_id: Option<Int64>,
    pub(crate) small_files: SafeInt,
}
