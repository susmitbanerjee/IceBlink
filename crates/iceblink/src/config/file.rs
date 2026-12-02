//! Serde types that mirror iceblink.toml key for key. Every table refuses unknown keys, so a typo
//! fails with the key's name and the keys that table accepts.

use std::net::{Ipv4Addr, SocketAddr};

use serde::Deserialize;

use super::secret::SecretReference;

/// iceblink.toml as written, before any rule is checked.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub(crate) struct Config {
    pub(super) server: ServerTable,
    pub(super) catalog: CatalogTable,
    pub(super) storage: StorageTable,
    /// Optional: without the table, Studio stays off.
    #[serde(default)]
    pub(super) studio: StudioTable,
}

/// The `[studio]` table: Iceblink Studio's HTTP listener. Every key is optional.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub(super) struct StudioTable {
    pub(super) enabled: bool,
    pub(super) http_listen: SocketAddr,
}

impl Default for StudioTable {
    /// Off, and on 127.0.0.1:8123 once turned on.
    fn default() -> Self {
        Self {
            enabled: false,
            http_listen: SocketAddr::from((Ipv4Addr::LOCALHOST, 8123)),
        }
    }
}

/// The `[server]` table: Iceblink's Postgres listener.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct ServerTable {
    pub(super) pg_listen: SocketAddr,
    pub(super) max_connections: u32,
    pub(super) statement_timeout: String,
}

/// The `[catalog]` table: the Iceberg REST catalog.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct CatalogTable {
    pub(super) uri: String,
    pub(super) warehouse: String,
    pub(super) credential: Option<SecretReference>,
    /// Accept a plain-http `uri` on another host (docs/adr/0012). Off unless written.
    #[serde(default)]
    pub(super) allow_plain_http: bool,
    pub(super) sigv4: Option<SigV4Table>,
}

/// The `[catalog.sigv4]` table: AWS request signing.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct SigV4Table {
    pub(super) region: String,
    pub(super) service: String,
    pub(super) profile: Option<String>,
}

/// The `[storage]` table: where table data lives and what Iceblink may read.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct StorageTable {
    pub(super) region: String,
    pub(super) endpoint: Option<String>,
    pub(super) path_style: bool,
    pub(super) allowed_prefixes: Vec<String>,
    pub(super) allow_local_files: bool,
    /// Accept a plain-http `endpoint` on another host (docs/adr/0012). Off unless written.
    #[serde(default)]
    pub(super) allow_plain_http: bool,
}
