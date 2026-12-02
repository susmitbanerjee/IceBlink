//! Iceblink Studio, the browser view over Iceblink, served under `/studio` on its own listener:
//! the single-page app's files, its API, and the security headers on every answer.
//!
//! The files come from `studio/dist`, bundled in by the `bundle` feature, which the iceblink
//! crate's `studio` feature turns on. Without them `/studio` answers 404 and says how to get a
//! build with Studio, so engine work never needs Node. See docs/adr/0016-studio-stack.md.

mod api;
mod assets;
mod auth;
mod bundle;
mod error;
mod headers;
mod random;
mod router;
mod server;

#[cfg(test)]
mod tests;

pub use api::error::ApiError;
pub use auth::{
    ApiRoutes, ApiState, AuthProvider, AuthedPrincipal, NoUsers, Principal, StartsWithPrincipal,
};
pub use bundle::Bundle;
pub use error::StudioError;
pub use server::{StudioSettings, serve};

// A release build with the bundle feature is a build that ships Studio, so it refuses to build
// without studio/dist. Debug builds go ahead and answer 404 at /studio: the engine gate builds
// with --all-features and must never need Node.
#[cfg(all(feature = "bundle", studio_dist_missing, not(debug_assertions)))]
compile_error!("Studio isn't built. Run make studio-build.");
