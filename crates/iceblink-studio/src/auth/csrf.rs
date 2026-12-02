//! Cross-site request refusal, on top of SameSite=Strict: every request that can change state
//! must carry `X-Iceblink-Request: 1` and an Origin that is Studio's own. A page on another site
//! can't set the header without a CORS preflight, which Studio never grants.

use axum::extract::{Request, State};
use axum::http::header::{HOST, ORIGIN};
use axum::http::{HeaderMap, Method};
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};

use super::routes::ApiState;
use crate::api::error::{ApiError, ErrorCode};

/// The header Studio's page sends with every request that isn't a read.
pub(crate) const MARKER: &str = "x-iceblink-request";

/// Passes reads; passes other requests only from Studio's own page.
pub(crate) async fn refuse_cross_site(
    State(state): State<ApiState>,
    request: Request,
    next: Next,
) -> Response {
    let read = matches!(*request.method(), Method::GET | Method::HEAD);
    if read || from_studio(request.headers(), state.secure()) {
        return next.run(request).await;
    }
    ApiError::new(
        ErrorCode::CrossSite,
        "Studio refused a request that didn't come from Studio's own page.",
        "Use Studio in the browser. Scripts must send X-Iceblink-Request: 1 and a matching Origin.",
    )
    .into_response()
}

fn from_studio(headers: &HeaderMap, secure: bool) -> bool {
    let marked = headers.get(MARKER).is_some_and(|value| value == "1");
    let scheme = if secure { "https" } else { "http" };
    let same_origin = match (headers.get(ORIGIN), headers.get(HOST)) {
        (Some(origin), Some(host)) => host
            .to_str()
            .is_ok_and(|host| origin.as_bytes() == format!("{scheme}://{host}").as_bytes()),
        _ => false,
    };
    marked && same_origin
}

#[cfg(test)]
mod tests {
    use axum::http::HeaderValue;

    use super::*;

    fn headers(pairs: &[(&'static str, &'static str)]) -> HeaderMap {
        let mut map = HeaderMap::new();
        for (name, value) in pairs {
            map.insert(*name, HeaderValue::from_static(value));
        }
        map
    }

    #[test]
    fn needs_the_marker_and_studios_own_origin() {
        let host = ("host", "127.0.0.1:8123");
        let cases = [
            (
                vec![host, (MARKER, "1"), ("origin", "http://127.0.0.1:8123")],
                false,
                true,
            ),
            (
                vec![host, ("origin", "http://127.0.0.1:8123")],
                false,
                false,
            ),
            (
                vec![host, (MARKER, "true"), ("origin", "http://127.0.0.1:8123")],
                false,
                false,
            ),
            (vec![host, (MARKER, "1")], false, false),
            (
                vec![host, (MARKER, "1"), ("origin", "http://evil.example")],
                false,
                false,
            ),
            (
                vec![host, (MARKER, "1"), ("origin", "http://127.0.0.1:8124")],
                false,
                false,
            ),
            (vec![host, (MARKER, "1"), ("origin", "null")], false, false),
            (
                vec![host, (MARKER, "1"), ("origin", "http://127.0.0.1:8123")],
                true,
                false,
            ),
            (
                vec![host, (MARKER, "1"), ("origin", "https://127.0.0.1:8123")],
                true,
                true,
            ),
        ];
        for (pairs, secure, want) in cases {
            assert_eq!(
                from_studio(&headers(&pairs), secure),
                want,
                "{pairs:?} secure={secure}"
            );
        }
    }
}
