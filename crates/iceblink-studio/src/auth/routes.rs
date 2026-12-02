//! The API's shared state, and the only way to add an endpoint that reads data: [`ApiRoutes`],
//! which accepts a handler only when its first argument is an [`AuthedPrincipal`]. A handler
//! without one doesn't compile (tests/ui/), so none can run a query without a principal.

use std::sync::Arc;

use axum::Router;
use axum::handler::Handler;
use axum::routing::{MethodRouter, delete, get, post, put};

use super::limiter::AttemptLimiter;
use super::principal::AuthedPrincipal;
use super::provider::AuthProvider;
use super::sessions::SessionStore;

/// What every API request can reach: sign-in, sessions and limits. Data access comes only
/// through an [`AuthedPrincipal`].
#[derive(Clone)]
pub struct ApiState(Arc<Inner>);

struct Inner {
    provider: Arc<dyn AuthProvider>,
    sessions: SessionStore,
    limiter: AttemptLimiter,
    secure: bool,
    version: &'static str,
}

impl ApiState {
    /// State for an API that signs people in with `provider`. `secure`: Studio is served over
    /// TLS, so the cookie is Secure and origins are https.
    pub(crate) fn new(
        provider: Arc<dyn AuthProvider>,
        version: &'static str,
        secure: bool,
    ) -> Self {
        let inner = Inner {
            provider,
            sessions: SessionStore::default(),
            limiter: AttemptLimiter::default(),
            secure,
            version,
        };
        Self(Arc::new(inner))
    }

    pub(crate) fn provider(&self) -> Arc<dyn AuthProvider> {
        Arc::clone(&self.0.provider)
    }

    pub(crate) fn sessions(&self) -> &SessionStore {
        &self.0.sessions
    }

    pub(crate) fn limiter(&self) -> &AttemptLimiter {
        &self.0.limiter
    }

    pub(crate) fn secure(&self) -> bool {
        self.0.secure
    }

    pub(crate) fn version(&self) -> &'static str {
        self.0.version
    }
}

mod sealed {
    pub trait Sealed {}
}

/// Implemented for a handler's extractors when the first is an [`AuthedPrincipal`]: axum
/// describes a handler's arguments as `(M, T1, …, Tn)`. Sealed; nothing else implements it.
pub trait StartsWithPrincipal: sealed::Sealed {}

/// Up to five extractors after the principal: more than any endpoint needs.
macro_rules! starts_with_principal {
    ($($rest:ident),*) => {
        impl<M, $($rest),*> sealed::Sealed for (M, AuthedPrincipal, $($rest),*) {}
        impl<M, $($rest),*> StartsWithPrincipal for (M, AuthedPrincipal, $($rest),*) {}
    };
}

starts_with_principal!();
starts_with_principal!(T1);
starts_with_principal!(T1, T2);
starts_with_principal!(T1, T2, T3);
starts_with_principal!(T1, T2, T3, T4);

/// Routes whose handlers all take the signed-in principal first.
#[derive(Default)]
pub struct ApiRoutes {
    router: Router<ApiState>,
}

impl ApiRoutes {
    /// No routes yet.
    pub fn new() -> Self {
        Self::default()
    }

    /// GET `path` with `handler`, whose first argument must be an [`AuthedPrincipal`].
    pub fn get<H, T>(self, path: &str, handler: H) -> Self
    where
        H: Handler<T, ApiState>,
        T: StartsWithPrincipal + 'static,
    {
        self.with(path, get(handler))
    }

    /// POST, as [`ApiRoutes::get`].
    pub fn post<H, T>(self, path: &str, handler: H) -> Self
    where
        H: Handler<T, ApiState>,
        T: StartsWithPrincipal + 'static,
    {
        self.with(path, post(handler))
    }

    /// PUT, as [`ApiRoutes::get`].
    pub fn put<H, T>(self, path: &str, handler: H) -> Self
    where
        H: Handler<T, ApiState>,
        T: StartsWithPrincipal + 'static,
    {
        self.with(path, put(handler))
    }

    /// DELETE, as [`ApiRoutes::get`].
    pub fn delete<H, T>(self, path: &str, handler: H) -> Self
    where
        H: Handler<T, ApiState>,
        T: StartsWithPrincipal + 'static,
    {
        self.with(path, delete(handler))
    }

    fn with(self, path: &str, route: MethodRouter<ApiState>) -> Self {
        Self {
            router: self.router.route(path, route),
        }
    }

    pub(crate) fn into_router(self) -> Router<ApiState> {
        self.router
    }
}
