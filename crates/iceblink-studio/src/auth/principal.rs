//! [`AuthedPrincipal`]: proof that a request carries a live session. Only its extractor makes
//! one, so a handler holding one knows who is asking.

use std::time::Duration;

use axum::extract::FromRequestParts;
use axum::http::request::Parts;

use super::cookie;
use super::provider::Principal;
use super::routes::ApiState;
use crate::api::error::{ApiError, ErrorCode};

/// The signed-in principal behind a request. Every endpoint that reads data takes one first.
#[derive(Clone, Debug)]
pub struct AuthedPrincipal {
    principal: Principal,
    remaining: Duration,
}

impl AuthedPrincipal {
    /// Who is asking.
    pub fn principal(&self) -> &Principal {
        &self.principal
    }

    /// How long until the session ends however active it is.
    pub(crate) fn remaining(&self) -> Duration {
        self.remaining
    }
}

impl FromRequestParts<ApiState> for AuthedPrincipal {
    type Rejection = ApiError;

    async fn from_request_parts(parts: &mut Parts, state: &ApiState) -> Result<Self, ApiError> {
        let live = cookie::session_id(&parts.headers).and_then(|id| state.sessions().touch(&id));
        let Some(live) = live else {
            return Err(ApiError::new(
                ErrorCode::NotSignedIn,
                "You aren't signed in, or your session ended.",
                "Sign in again. Sessions end after 30 minutes idle or 12 hours.",
            ));
        };
        Ok(Self {
            principal: live.principal,
            remaining: live.remaining,
        })
    }
}
