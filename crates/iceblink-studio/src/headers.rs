//! The security headers on every Studio answer, errors included (AGENTS.md, Studio rules).
//! `vite preview` sends the same set (studio/vite.config.ts), so the browser tests run under it.

use axum::http::{HeaderName, HeaderValue};
use axum::response::Response;

/// Studio's Content-Security-Policy: everything from Studio's own origin, no inline script or
/// style, no plugins, no framing. A component that truly needs inline style attributes adds
/// `style-src-attr` through an ADR. Never `unsafe-eval`.
pub(crate) const POLICY: &str = concat!(
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; ",
    "font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; ",
    "form-action 'self'; frame-ancestors 'none'"
);

/// Every security header, by its lowercase name, and its value.
pub(crate) const SECURITY_HEADERS: [(&str, &str); 5] = [
    ("content-security-policy", POLICY),
    ("x-content-type-options", "nosniff"),
    ("referrer-policy", "no-referrer"),
    ("cross-origin-opener-policy", "same-origin"),
    (
        "permissions-policy",
        "camera=(), microphone=(), geolocation=()",
    ),
];

/// Sets Studio's security headers on `response`, replacing any it had.
pub(crate) async fn secure(mut response: Response) -> Response {
    let headers = response.headers_mut();
    for (name, value) in SECURITY_HEADERS {
        headers.insert(
            HeaderName::from_static(name),
            HeaderValue::from_static(value),
        );
    }
    response
}
