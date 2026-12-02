//! Studio's routes under /studio: the API, the single-page app's files, and the fallback that
//! hands every other path under /studio to the app's own router.

use std::sync::Arc;

use axum::Router;
use axum::extract::State;
use axum::http::header::{
    ACCEPT_ENCODING, ALLOW, CACHE_CONTROL, CONTENT_ENCODING, CONTENT_TYPE, VARY,
};
use axum::http::{HeaderMap, HeaderValue, Method, StatusCode, Uri};
use axum::middleware::map_response;
use axum::response::{IntoResponse, Response};

use crate::api::error::{ApiError, ErrorCode};
use crate::assets::{Asset, Assets};
use crate::auth::ApiState;
use crate::{api, headers};

/// The page the single-page app starts from.
const INDEX: &str = "index.html";

const OUTSIDE_STUDIO: &str = "Iceblink serves nothing at this path. Studio is at /studio.";
const NO_SUCH_FILE: &str = "This Studio file doesn't exist. If iceblink was upgraded since this \
                            page loaded, reload it.";

/// What Studio serves: its files, or the reason this build has none.
#[derive(Debug)]
pub(crate) enum Site {
    Files(Assets),
    /// Every path under /studio answers 404 with this explanation.
    Missing(&'static str),
}

/// Studio's router: the API under /studio/api/v1, signing people in through `api`, and the
/// app's files. Every answer, errors included, carries the security headers.
pub(crate) fn router(site: Site, api: ApiState) -> Router {
    let mut router = Router::new();
    if matches!(site, Site::Files(_)) {
        router = router.nest_service("/studio/api/v1", api::routes(api));
    }
    router
        .fallback(fallback)
        .with_state(Arc::new(site))
        .layer(map_response(headers::secure))
}

/// Every request no route matched: Studio's files, the index for client routes, or a 404.
async fn fallback(
    State(site): State<Arc<Site>>,
    method: Method,
    uri: Uri,
    request: HeaderMap,
) -> Response {
    if method != Method::GET && method != Method::HEAD {
        let message = "Studio answers only GET and HEAD requests.";
        return (
            StatusCode::METHOD_NOT_ALLOWED,
            [(ALLOW, "GET, HEAD")],
            plain(message),
        )
            .into_response();
    }
    let Some(path) = studio_path(uri.path()) else {
        return not_found(OUTSIDE_STUDIO);
    };
    match &*site {
        Site::Missing(problem) => not_found(problem),
        Site::Files(assets) => serve_file(assets, path, &request),
    }
}

/// The path under /studio/: `""` for /studio and /studio/, `sql` for /studio/sql. `None` outside.
fn studio_path(path: &str) -> Option<&str> {
    if path == "/studio" {
        Some("")
    } else {
        path.strip_prefix("/studio/")
    }
}

/// A file from studio/dist, or index.html for any path the app routes itself.
fn serve_file(assets: &Assets, path: &str, request: &HeaderMap) -> Response {
    if path == "api" || path.starts_with("api/") {
        return ApiError::new(
            ErrorCode::NotFound,
            "Studio's API has no endpoint at this path; its endpoints are under /studio/api/v1.",
            "If iceblink was upgraded since this page loaded, reload it.",
        )
        .into_response();
    }
    let asset = match assets.get(path) {
        Some(asset) => asset,
        None if path.starts_with("assets/") => return not_found(NO_SUCH_FILE),
        None => match assets.get(INDEX) {
            Some(index) => index,
            None => return not_found(NO_SUCH_FILE),
        },
    };
    file_response(asset, &accept_encoding(request))
}

/// Every Accept-Encoding value the client sent, as one list.
fn accept_encoding(request: &HeaderMap) -> String {
    let values: Vec<&str> = request
        .get_all(ACCEPT_ENCODING)
        .iter()
        .filter_map(|value| value.to_str().ok())
        .collect();
    values.join(", ")
}

fn file_response(asset: &Asset, accept_encoding: &str) -> Response {
    let (encoding, body) = asset.body_for(accept_encoding);
    let mut headers = HeaderMap::new();
    headers.insert(CONTENT_TYPE, HeaderValue::from_static(asset.content_type));
    headers.insert(CACHE_CONTROL, HeaderValue::from_static(asset.cache_control));
    if asset.has_copies() {
        headers.insert(VARY, HeaderValue::from_static("accept-encoding"));
    }
    if let Some(encoding) = encoding {
        headers.insert(CONTENT_ENCODING, HeaderValue::from_static(encoding.token()));
    }
    (headers, body).into_response()
}

fn not_found(message: &str) -> Response {
    (
        StatusCode::NOT_FOUND,
        [(CACHE_CONTROL, "no-store")],
        plain(message),
    )
        .into_response()
}

/// A plain-text body: the message and a newline, for people reading it with curl.
fn plain(message: &str) -> ([(axum::http::HeaderName, &'static str); 1], String) {
    (
        [(CONTENT_TYPE, "text/plain; charset=utf-8")],
        format!("{message}\n"),
    )
}
