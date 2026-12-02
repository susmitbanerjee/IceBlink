//! The session cookie: `iceblink_session`, HttpOnly, SameSite=Strict, Path=/studio, and Secure
//! whenever Studio is served over TLS. It holds the session ID and nothing else.

use axum::http::HeaderMap;
use axum::http::header::COOKIE;

const NAME: &str = "iceblink_session";

/// The Set-Cookie value that starts a session.
pub(crate) fn set(id: &str, secure: bool) -> String {
    format!("{NAME}={id}; {}", attributes(secure))
}

/// The Set-Cookie value that ends it in the browser too.
pub(crate) fn clear(secure: bool) -> String {
    format!("{NAME}=; Max-Age=0; {}", attributes(secure))
}

fn attributes(secure: bool) -> &'static str {
    if secure {
        "HttpOnly; SameSite=Strict; Path=/studio; Secure"
    } else {
        "HttpOnly; SameSite=Strict; Path=/studio"
    }
}

/// The session ID from the request's Cookie headers, if any.
pub(crate) fn session_id(headers: &HeaderMap) -> Option<String> {
    headers
        .get_all(COOKIE)
        .iter()
        .filter_map(|value| value.to_str().ok())
        .flat_map(|value| value.split(';'))
        .find_map(|pair| {
            let (name, value) = pair.trim().split_once('=')?;
            (name == NAME && !value.is_empty()).then(|| value.to_owned())
        })
}

#[cfg(test)]
mod tests {
    use axum::http::HeaderValue;

    use super::*;

    #[test]
    fn the_cookie_is_http_only_strict_and_scoped_to_studio() {
        assert_eq!(
            set("ab12", false),
            "iceblink_session=ab12; HttpOnly; SameSite=Strict; Path=/studio"
        );
        assert!(set("ab12", true).ends_with("; Secure"));
        assert_eq!(
            clear(false),
            "iceblink_session=; Max-Age=0; HttpOnly; SameSite=Strict; Path=/studio"
        );
    }

    #[test]
    fn finds_the_session_among_other_cookies() {
        let mut headers = HeaderMap::new();
        headers.append(
            COOKIE,
            HeaderValue::from_static("theme=dark; iceblink_session=ab12"),
        );
        headers.append(COOKIE, HeaderValue::from_static("other=1"));
        assert_eq!(session_id(&headers).as_deref(), Some("ab12"));
        assert_eq!(session_id(&HeaderMap::new()), None);
        let mut empty = HeaderMap::new();
        empty.append(COOKIE, HeaderValue::from_static("iceblink_session="));
        assert_eq!(session_id(&empty), None);
    }
}
