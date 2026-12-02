//! Serves Studio on a bound listener until shutdown.

use std::net::SocketAddr;
use std::sync::Arc;

use tokio::net::TcpListener;
use tokio_util::sync::CancellationToken;

use crate::auth::{ApiState, NoUsers};
use crate::error::StudioError;
use crate::{bundle, router};

/// Where Studio listens: `[studio] http_listen` in iceblink.toml.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct StudioSettings {
    /// Address the Studio listener binds. Loopback only until password login arrives (v0.1).
    pub listen: SocketAddr,
}

/// Serves Studio on `listener` until `shutdown` is cancelled, then lets in-flight requests end.
/// `version` is the iceblink version Studio's API reports.
///
/// # Errors
///
/// [`StudioError::Serve`] if accepting connections fails.
pub async fn serve(
    listener: TcpListener,
    version: &'static str,
    shutdown: CancellationToken,
) -> Result<(), StudioError> {
    // Sign-in checks the SCRAM verifiers v0.1 adds to iceblink.toml; until then nobody can.
    tracing::warn!("Studio sign-in has no users until iceblink.toml can hold them (v0.1)");
    // No TLS yet, so the cookie isn't Secure; the listener is loopback-only until v0.1.
    let api = ApiState::new(Arc::new(NoUsers), version, false);
    let app = router::router(bundle::site(), api);
    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .with_graceful_shutdown(shutdown.cancelled_owned())
    .await
    .map_err(|source| StudioError::Serve { source })
}
