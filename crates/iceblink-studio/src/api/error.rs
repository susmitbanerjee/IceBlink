//! The one error body every API failure answers with: what happened, what to do, and an ID to
//! find it in the log. Messages never carry internals; those go to the log under the same ID.

use axum::Json;
use axum::extract::rejection::JsonRejection;
use axum::extract::{FromRequest, Request};
use axum::http::StatusCode;
use axum::http::header::CACHE_CONTROL;
use axum::response::{IntoResponse, Response};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};

use crate::random::random_hex;

/// What kind of failure, with the HTTP status it answers with.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) enum ErrorCode {
    /// 400: the request is malformed.
    BadRequest,
    /// 401: no session, or it expired.
    NotSignedIn,
    /// 401: sign-in failed.
    WrongCredentials,
    /// 403: the caller may not do this.
    Forbidden,
    /// 403: a state-changing request didn't come from Studio's own page.
    CrossSite,
    /// 404: no such endpoint, table, query or notebook.
    NotFound,
    /// 405: the endpoint exists, but not for this method.
    MethodNotAllowed,
    /// 408: the work took longer than allowed.
    Timeout,
    /// 413: the request body is too large.
    TooLarge,
    /// 429: too many attempts; wait and try again.
    TooManyAttempts,
    /// 500: a bug in Iceblink.
    Internal,
}

impl ErrorCode {
    fn status(self) -> StatusCode {
        match self {
            Self::BadRequest => StatusCode::BAD_REQUEST,
            Self::NotSignedIn | Self::WrongCredentials => StatusCode::UNAUTHORIZED,
            Self::Forbidden | Self::CrossSite => StatusCode::FORBIDDEN,
            Self::NotFound => StatusCode::NOT_FOUND,
            Self::MethodNotAllowed => StatusCode::METHOD_NOT_ALLOWED,
            Self::Timeout => StatusCode::REQUEST_TIMEOUT,
            Self::TooLarge => StatusCode::PAYLOAD_TOO_LARGE,
            Self::TooManyAttempts => StatusCode::TOO_MANY_REQUESTS,
            Self::Internal => StatusCode::INTERNAL_SERVER_ERROR,
        }
    }
}

/// The body of every failed API request.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct ErrorBody {
    pub(crate) error: ErrorDetail,
}

/// What went wrong, why, and what to do next.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[cfg_attr(test, derive(ts_rs::TS))]
pub(crate) struct ErrorDetail {
    pub(crate) code: ErrorCode,
    /// What happened, for a person. Never internals.
    pub(crate) message: String,
    /// What to do next.
    pub(crate) fix: String,
    /// Finds this failure in Iceblink's log.
    pub(crate) request_id: String,
}

/// A failed API request, answered with the error body and its HTTP status.
#[derive(Debug)]
pub struct ApiError {
    code: ErrorCode,
    message: String,
    fix: String,
}

impl ApiError {
    pub(crate) fn new(code: ErrorCode, message: impl Into<String>, fix: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
            fix: fix.into(),
        }
    }

    /// A bug. `detail` goes to the log only; the caller sees the request ID.
    pub(crate) fn internal(detail: &dyn std::fmt::Display) -> Self {
        tracing::error!(%detail, "Studio API request failed");
        Self::new(
            ErrorCode::Internal,
            "Studio hit a problem it didn't expect.",
            "Try again. If it keeps happening, report it with the request ID.",
        )
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let request_id = random_hex(8).unwrap_or_else(|| "unavailable".to_owned());
        tracing::info!(request_id, code = ?self.code, "Studio API request refused");
        let body = ErrorBody {
            error: ErrorDetail {
                code: self.code,
                message: self.message,
                fix: self.fix,
                request_id,
            },
        };
        (
            self.code.status(),
            [(CACHE_CONTROL, "no-store")],
            Json(body),
        )
            .into_response()
    }
}

/// A JSON request body whose problems answer in the error format, not as plain text.
#[derive(Debug)]
pub(crate) struct ApiJson<T>(pub(crate) T);

impl<T: DeserializeOwned, S: Send + Sync> FromRequest<S> for ApiJson<T> {
    type Rejection = ApiError;

    async fn from_request(request: Request, state: &S) -> Result<Self, ApiError> {
        match Json::<T>::from_request(request, state).await {
            Ok(Json(value)) => Ok(Self(value)),
            Err(rejection) => Err(rejected(&rejection)),
        }
    }
}

fn rejected(rejection: &JsonRejection) -> ApiError {
    if rejection.status() == StatusCode::PAYLOAD_TOO_LARGE {
        return ApiError::new(
            ErrorCode::TooLarge,
            "The request body is larger than Studio accepts (1 MiB).",
            "Send less at once, such as a shorter notebook.",
        );
    }
    ApiError::new(
        ErrorCode::BadRequest,
        format!(
            "The request body isn't what this endpoint takes: {}",
            rejection.body_text()
        ),
        "Send JSON with Content-Type: application/json, shaped as docs/studio-api.md says.",
    )
}
