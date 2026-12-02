//! The caller's notebooks, the access matrix, and connection details.

use serde::{Deserialize, Serialize};

use super::common::{ClientKind, TableRef};
use super::scalars::Timestamp;

/// A notebook in the list.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct NotebookSummary {
    pub(crate) id: String,
    pub(crate) title: String,
    pub(crate) updated_at: Timestamp,
}

/// GET /notebooks: the caller's own notebooks, from `_iceblink/notebooks/`.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct NotebookList {
    pub(crate) notebooks: Vec<NotebookSummary>,
}

/// One SQL cell.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct NotebookCell {
    pub(crate) id: String,
    pub(crate) sql: String,
}

/// GET /notebooks/{id}.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct Notebook {
    pub(crate) id: String,
    pub(crate) title: String,
    pub(crate) cells: Vec<NotebookCell>,
    pub(crate) updated_at: Timestamp,
}

/// PUT /notebooks/{id}: the whole notebook, replacing what was saved.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct NotebookSave {
    pub(crate) title: String,
    pub(crate) cells: Vec<NotebookCell>,
}

/// What kind of principal a grant belongs to.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) enum PrincipalKind {
    /// A person.
    User,
    /// A role people hold.
    Role,
    /// A service account, such as a dashboard backend.
    Service,
    /// An MCP agent.
    Agent,
    /// A Slack channel.
    Slack,
}

/// One principal's access to one table.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct Grant {
    pub(crate) principal: String,
    pub(crate) kind: PrincipalKind,
    pub(crate) table: TableRef,
    /// The row filter in words, such as `tenant_id = caller's tenant`; null for all rows.
    pub(crate) row_filter: Option<String>,
    pub(crate) masked_columns: Vec<String>,
}

/// GET /access: the policy matrix.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct AccessMatrix {
    pub(crate) grants: Vec<Grant>,
    /// Whether the caller may test as another principal (admins only).
    pub(crate) can_test_as: bool,
}

/// POST /access/test: run the policy for `principal` against `sql`, without reading data.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct AccessTest {
    pub(crate) principal: String,
    pub(crate) sql: String,
}

/// What the policy would do.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct AccessTestResult {
    pub(crate) principal: String,
    pub(crate) allowed: bool,
    /// Why, in words, naming the grant or the missing one.
    pub(crate) reason: String,
    pub(crate) row_filters: Vec<String>,
    pub(crate) masked_columns: Vec<String>,
}

/// How one kind of client connects.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct ConnectionDetails {
    pub(crate) client: ClientKind,
    /// Such as `psql` or `Metabase`.
    pub(crate) title: String,
    pub(crate) host: String,
    pub(crate) port: u16,
    pub(crate) database: String,
    /// A ready-to-paste command or URL, without a password.
    pub(crate) snippet: String,
}

/// GET /connect.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct ConnectInfo {
    pub(crate) clients: Vec<ConnectionDetails>,
}
