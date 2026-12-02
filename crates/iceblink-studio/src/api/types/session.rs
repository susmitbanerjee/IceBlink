//! POST, GET and DELETE /session: signing in and out.

use secrecy::SecretString;
use serde::{Deserialize, Serialize};

/// POST /session: the same user name and password as for Postgres.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct SignInRequest {
    pub(crate) user: String,
    #[cfg_attr(test, ts(type = "string"))]
    pub(crate) password: SecretString,
}

/// The signed-in principal and how long the session has left.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct SessionResponse {
    pub(crate) user: String,
    /// Seconds until the session ends however active it is (12 hours after sign-in).
    pub(crate) expires_in_seconds: u32,
    /// Seconds of inactivity that end the session (30 minutes).
    pub(crate) idle_timeout_seconds: u32,
}
