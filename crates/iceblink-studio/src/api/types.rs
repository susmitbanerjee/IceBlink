//! Studio's request and response types, with their TypeScript generated into
//! studio/src/api/types.gen.ts (see typescript.rs). Field names are camelCase on the wire.
//!
//! Encoding rules (scalars.rs): bigint and decimal values are strings; floats are numbers;
//! timestamps are RFC 3339 strings with an offset; byte counts are strings, because they can pass
//! 2^53; counts that never can are numbers.
//!
//! Most shapes wait for their handlers, which arrive with each screen.

use serde::{Deserialize, Serialize};

#[cfg_attr(
    not(test),
    expect(dead_code, reason = "shapes for handlers that arrive with each screen")
)]
mod catalog;
#[cfg_attr(
    not(test),
    expect(dead_code, reason = "shapes for handlers that arrive with each screen")
)]
mod common;
#[cfg_attr(
    not(test),
    expect(dead_code, reason = "shapes for handlers that arrive with each screen")
)]
mod overview;
#[cfg_attr(
    not(test),
    expect(dead_code, reason = "shapes for handlers that arrive with each screen")
)]
mod queries;
#[cfg_attr(
    not(test),
    expect(dead_code, reason = "shapes for handlers that arrive with each screen")
)]
mod scalars;
mod session;
#[cfg_attr(
    not(test),
    expect(dead_code, reason = "shapes for handlers that arrive with each screen")
)]
mod tables;
#[cfg_attr(
    not(test),
    expect(dead_code, reason = "shapes for handlers that arrive with each screen")
)]
mod workspace;

#[cfg(test)]
pub(crate) use self::{
    catalog::*, common::*, overview::*, queries::*, scalars::*, tables::*, workspace::*,
};
pub(crate) use session::{SessionResponse, SignInRequest};

/// GET /version: which iceblink is running.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct VersionResponse {
    /// The iceblink version, such as `0.1.0`.
    pub(crate) version: String,
}
