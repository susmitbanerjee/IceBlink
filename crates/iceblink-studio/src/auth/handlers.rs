//! POST, GET and DELETE /session.

use std::net::SocketAddr;
use std::time::Duration;

use axum::Json;
use axum::extract::{ConnectInfo, State};
use axum::http::header::SET_COOKIE;
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};

use super::cookie;
use super::principal::AuthedPrincipal;
use super::routes::ApiState;
use super::sessions::{ABSOLUTE, IDLE};
use crate::api::error::{ApiError, ApiJson, ErrorCode};
use crate::api::types::{SessionResponse, SignInRequest};

/// The one answer to a failed sign-in, whatever failed: user name, password, or both.
const WRONG: &str = "Wrong user name or password";

/// POST /session: sign in with the Postgres user name and password.
pub(crate) async fn sign_in(
    State(state): State<ApiState>,
    ConnectInfo(client): ConnectInfo<SocketAddr>,
    ApiJson(request): ApiJson<SignInRequest>,
) -> Result<Response, ApiError> {
    let keys = [
        format!("ip:{}", client.ip()),
        format!("user:{}", request.user),
    ];
    if !state.limiter().allows(&keys) {
        return Err(ApiError::new(
            ErrorCode::TooManyAttempts,
            "Too many sign-in attempts in the last minute.",
            "Wait a minute, then try again.",
        ));
    }
    let provider = state.provider();
    let SignInRequest { user, password } = request;
    let verified = tokio::task::spawn_blocking(move || provider.verify(&user, &password))
        .await
        .map_err(|error| ApiError::internal(&error))?;
    let Some(principal) = verified else {
        state.limiter().failed(&keys);
        tracing::info!(client = %client.ip(), "Studio sign-in failed");
        return Err(ApiError::new(
            ErrorCode::WrongCredentials,
            WRONG,
            "Use the same user name and password as for psql.",
        ));
    };
    let id = state
        .sessions()
        .create(principal.clone())
        .ok_or_else(|| ApiError::internal(&"the operating system's random generator failed"))?;
    let body = session_body(principal.name(), ABSOLUTE);
    Ok(([(SET_COOKIE, cookie::set(&id, state.secure()))], Json(body)).into_response())
}

/// GET /session: who is signed in, and for how long.
pub(crate) async fn session_info(principal: AuthedPrincipal) -> Json<SessionResponse> {
    Json(session_body(
        principal.principal().name(),
        principal.remaining(),
    ))
}

/// DELETE /session: sign out. The session ends on the server, and the cookie in the browser.
pub(crate) async fn sign_out(State(state): State<ApiState>, headers: HeaderMap) -> Response {
    if let Some(id) = cookie::session_id(&headers) {
        state.sessions().remove(&id);
    }
    (
        StatusCode::NO_CONTENT,
        [(SET_COOKIE, cookie::clear(state.secure()))],
    )
        .into_response()
}

fn session_body(user: &str, remaining: Duration) -> SessionResponse {
    let seconds = |duration: Duration| u32::try_from(duration.as_secs()).unwrap_or(u32::MAX);
    SessionResponse {
        user: user.to_owned(),
        expires_in_seconds: seconds(remaining),
        idle_timeout_seconds: seconds(IDLE),
    }
}
