//! Studio's API under /studio/api/v1/: internal to Studio and versioned, but not a public API.
//! Every answer is `Cache-Control: no-store`, and every failure uses the error body in error.rs.

use axum::extract::{DefaultBodyLimit, State};
use axum::http::header::{CACHE_CONTROL, CONTENT_TYPE};
use axum::http::{HeaderValue, StatusCode};
use axum::middleware::{from_fn_with_state, map_response};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};

use crate::auth::{self, ApiRoutes, ApiState};

pub(crate) mod error;
pub(crate) mod types;

#[cfg(test)]
mod typescript;

use error::{ApiError, ErrorCode};
use types::VersionResponse;

/// The largest request body the API reads: room for a long notebook, not for a data upload.
const BODY_LIMIT: usize = 1 << 20;

/// The API's routes, to nest under /studio/api/v1. Endpoints that read data go through
/// [`ApiRoutes`], so each takes an `AuthedPrincipal`; only the version and the sign-in itself
/// answer without one.
pub(crate) fn routes(state: ApiState) -> Router {
    ApiRoutes::new()
        .get("/session", auth::session_info)
        .into_router()
        .route("/session", post(auth::sign_in).delete(auth::sign_out))
        .route("/version", get(version))
        .fallback(no_such_endpoint)
        .layer(from_fn_with_state(state.clone(), auth::refuse_cross_site))
        .layer(DefaultBodyLimit::max(BODY_LIMIT))
        .layer(map_response(finish))
        .with_state(state)
}

async fn version(State(state): State<ApiState>) -> Json<VersionResponse> {
    Json(VersionResponse {
        version: state.version().to_owned(),
    })
}

async fn no_such_endpoint() -> ApiError {
    ApiError::new(
        ErrorCode::NotFound,
        "Studio's API has no endpoint at this path.",
        "If iceblink was upgraded since this page loaded, reload it.",
    )
}

/// Every answer: never stored, since it depends on who asks; and axum's own bare 405 turned
/// into the error body, keeping its Allow header.
async fn finish(response: Response) -> Response {
    let mut response = if response.status() == StatusCode::METHOD_NOT_ALLOWED
        && !response.headers().contains_key(CONTENT_TYPE)
    {
        let allow = response.headers().get(axum::http::header::ALLOW).cloned();
        let mut json = ApiError::new(
            ErrorCode::MethodNotAllowed,
            "This endpoint doesn't take that method.",
            "Check the method against docs/studio-api.md.",
        )
        .into_response();
        if let Some(allow) = allow {
            json.headers_mut().insert(axum::http::header::ALLOW, allow);
        }
        json
    } else {
        response
    };
    response
        .headers_mut()
        .insert(CACHE_CONTROL, HeaderValue::from_static("no-store"));
    response
}
