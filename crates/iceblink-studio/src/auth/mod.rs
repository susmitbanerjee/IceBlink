//! Sign-in and sessions for Studio's API.
//!
//! Studio signs people in with their Postgres user name and password, checked by an
//! [`AuthProvider`]. A session is a random 256-bit ID kept in memory beside the principal; the
//! HttpOnly, SameSite=Strict cookie carries only the ID. Requests that change state must also
//! carry `X-Iceblink-Request: 1` and Studio's own Origin. Sign-in failures are limited per
//! address and per user name, and always read "Wrong user name or password".

mod cookie;
mod csrf;
mod handlers;
mod limiter;
mod principal;
mod provider;
mod routes;
mod sessions;

#[cfg(test)]
mod tests;

pub(crate) use csrf::refuse_cross_site;
pub(crate) use handlers::{session_info, sign_in, sign_out};
pub use principal::AuthedPrincipal;
pub use provider::{AuthProvider, NoUsers, Principal};
pub use routes::{ApiRoutes, ApiState, StartsWithPrincipal};
