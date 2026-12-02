//! Sign-in, sessions, cross-site refusal and attempt limits, through the API's real routes with
//! a test double for the AuthProvider seam.

use std::error::Error;
use std::net::SocketAddr;
use std::sync::Arc;
use std::time::Duration;

use axum::Router;
use axum::body::{Body, to_bytes};
use axum::extract::connect_info::MockConnectInfo;
use axum::http::header::{CACHE_CONTROL, CONTENT_TYPE, COOKIE, SET_COOKIE};
use axum::http::{Method, Request, StatusCode};
use axum::response::Response;
use secrecy::{ExposeSecret, SecretString};
use serde_json::{Value, json};
use tower::ServiceExt;

use super::provider::constant_time_eq;
use super::sessions::{ABSOLUTE, IDLE};
use super::{ApiState, AuthProvider, Principal};
use crate::api;

type TestResult = Result<(), Box<dyn Error>>;

const HOST: &str = "127.0.0.1:8123";
const ORIGIN: &str = "http://127.0.0.1:8123";

/// One user, `analyst` with password `hunter2`. Compares in constant time, and against a dummy
/// for unknown users, as a real provider must.
struct OneUser;

impl AuthProvider for OneUser {
    fn verify(&self, user: &str, password: &SecretString) -> Option<Principal> {
        let stored: &[u8] = if user == "analyst" {
            b"hunter2"
        } else {
            b"not-a-real-password"
        };
        let matches = constant_time_eq(password.expose_secret().as_bytes(), stored);
        (matches && user == "analyst").then(|| Principal::new(user))
    }
}

fn api() -> Router {
    let state = ApiState::new(Arc::new(OneUser), "9.9.9-test", false);
    api::routes(state).layer(MockConnectInfo(SocketAddr::from(([10, 0, 0, 9], 50_000))))
}

/// A request as Studio's page sends it: marker header, own Origin, and the cookie if any.
fn studio_request(
    method: Method,
    path: &str,
    body: Option<Value>,
    cookie: Option<&str>,
) -> Request<Body> {
    let mut request = Request::builder()
        .method(method)
        .uri(path)
        .header("host", HOST)
        .header("origin", ORIGIN)
        .header("x-iceblink-request", "1");
    if let Some(cookie) = cookie {
        request = request.header(COOKIE, cookie);
    }
    let body = match body {
        Some(json) => {
            request = request.header(CONTENT_TYPE, "application/json");
            Body::from(json.to_string())
        }
        None => Body::empty(),
    };
    request.body(body).unwrap_or_default()
}

async fn send(
    router: &Router,
    request: Request<Body>,
) -> Result<(StatusCode, Option<String>, Value), Box<dyn Error>> {
    let response: Response = router.clone().oneshot(request).await?;
    let status = response.status();
    assert_eq!(
        response
            .headers()
            .get(CACHE_CONTROL)
            .and_then(|v| v.to_str().ok()),
        Some("no-store")
    );
    let cookie = response
        .headers()
        .get(SET_COOKIE)
        .and_then(|v| v.to_str().ok())
        .map(str::to_owned);
    let bytes = to_bytes(response.into_body(), 1 << 20).await?;
    let body = if bytes.is_empty() {
        Value::Null
    } else {
        serde_json::from_slice(&bytes)?
    };
    Ok((status, cookie, body))
}

async fn sign_in(
    router: &Router,
    user: &str,
    password: &str,
) -> Result<(StatusCode, Option<String>, Value), Box<dyn Error>> {
    let body = json!({ "user": user, "password": password });
    send(
        router,
        studio_request(Method::POST, "/session", Some(body), None),
    )
    .await
}

/// `name=value` from a Set-Cookie header, as the browser would send it back.
fn cookie_pair(set_cookie: Option<&str>) -> String {
    set_cookie
        .and_then(|value| value.split(';').next())
        .unwrap_or_default()
        .to_owned()
}

fn error_code(body: &Value) -> &str {
    body["error"]["code"].as_str().unwrap_or_default()
}

#[tokio::test]
async fn sign_in_starts_a_session_behind_a_strict_http_only_cookie() -> TestResult {
    let router = api();
    let (status, set_cookie, body) = sign_in(&router, "analyst", "hunter2").await?;
    assert_eq!(status, StatusCode::OK);
    let set_cookie = set_cookie.unwrap_or_default();
    assert!(set_cookie.starts_with("iceblink_session="), "{set_cookie}");
    assert!(
        set_cookie.ends_with("; HttpOnly; SameSite=Strict; Path=/studio"),
        "{set_cookie}"
    );
    assert_eq!(
        cookie_pair(Some(&set_cookie)).len(),
        "iceblink_session=".len() + 64
    );
    assert_eq!(
        body,
        json!({ "user": "analyst", "expiresInSeconds": 43_200, "idleTimeoutSeconds": 1800 })
    );

    let (status, _, body) = send(
        &router,
        studio_request(
            Method::GET,
            "/session",
            None,
            Some(&cookie_pair(Some(&set_cookie))),
        ),
    )
    .await?;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["user"], "analyst");
    Ok(())
}

#[tokio::test]
async fn a_wrong_password_and_an_unknown_user_fail_identically() -> TestResult {
    let router = api();
    let (wrong_status, wrong_cookie, wrong) = sign_in(&router, "analyst", "hunter3").await?;
    let (unknown_status, unknown_cookie, unknown) = sign_in(&router, "nobody", "hunter2").await?;
    for (status, cookie, body) in [
        (wrong_status, wrong_cookie, &wrong),
        (unknown_status, unknown_cookie, &unknown),
    ] {
        assert_eq!(status, StatusCode::UNAUTHORIZED);
        assert_eq!(cookie, None);
        assert_eq!(error_code(body), "wrong_credentials");
        assert_eq!(body["error"]["message"], "Wrong user name or password");
    }
    let without_id = |body: &Value| {
        let mut body = body.clone();
        body["error"]["requestId"] = Value::Null;
        body
    };
    assert_eq!(without_id(&wrong), without_id(&unknown));
    Ok(())
}

#[tokio::test]
async fn every_failure_answers_with_the_one_error_body() -> TestResult {
    let router = api();
    let (status, _, body) =
        send(&router, studio_request(Method::GET, "/session", None, None)).await?;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    let detail = body["error"].as_object().map(|map| {
        let mut keys: Vec<_> = map.keys().cloned().collect();
        keys.sort();
        keys
    });
    assert_eq!(
        detail,
        Some(vec![
            "code".into(),
            "fix".into(),
            "message".into(),
            "requestId".into()
        ])
    );
    assert_eq!(error_code(&body), "not_signed_in");
    assert_eq!(body["error"]["requestId"].as_str().map(str::len), Some(16));

    let (status, _, body) = send(
        &router,
        studio_request(Method::POST, "/session", Some(json!({ "user": 1 })), None),
    )
    .await?;
    assert_eq!(
        (status, error_code(&body)),
        (StatusCode::BAD_REQUEST, "bad_request")
    );

    let huge = json!({ "user": "analyst", "password": "x".repeat(2 << 20) });
    let (status, _, body) = send(
        &router,
        studio_request(Method::POST, "/session", Some(huge), None),
    )
    .await?;
    assert_eq!(
        (status, error_code(&body)),
        (StatusCode::PAYLOAD_TOO_LARGE, "too_large")
    );
    Ok(())
}

#[tokio::test]
async fn sign_out_ends_the_session_on_the_server_and_in_the_browser() -> TestResult {
    let router = api();
    let (_, set_cookie, _) = sign_in(&router, "analyst", "hunter2").await?;
    let cookie = cookie_pair(set_cookie.as_deref());
    let (status, cleared, _) = send(
        &router,
        studio_request(Method::DELETE, "/session", None, Some(&cookie)),
    )
    .await?;
    assert_eq!(status, StatusCode::NO_CONTENT);
    assert!(cleared.is_some_and(|value| value.contains("Max-Age=0")));
    let (status, _, body) = send(
        &router,
        studio_request(Method::GET, "/session", None, Some(&cookie)),
    )
    .await?;
    assert_eq!(
        (status, error_code(&body)),
        (StatusCode::UNAUTHORIZED, "not_signed_in")
    );
    Ok(())
}

#[tokio::test(start_paused = true)]
async fn sessions_end_after_thirty_idle_minutes() -> TestResult {
    let router = api();
    let (_, set_cookie, _) = sign_in(&router, "analyst", "hunter2").await?;
    let cookie = cookie_pair(set_cookie.as_deref());
    tokio::time::advance(IDLE - Duration::from_secs(1)).await;
    let (status, _, _) = send(
        &router,
        studio_request(Method::GET, "/session", None, Some(&cookie)),
    )
    .await?;
    assert_eq!(status, StatusCode::OK);
    tokio::time::advance(IDLE).await;
    let (status, _, body) = send(
        &router,
        studio_request(Method::GET, "/session", None, Some(&cookie)),
    )
    .await?;
    assert_eq!(
        (status, error_code(&body)),
        (StatusCode::UNAUTHORIZED, "not_signed_in")
    );
    Ok(())
}

#[tokio::test(start_paused = true)]
async fn sessions_end_twelve_hours_after_sign_in_however_active() -> TestResult {
    let router = api();
    let (_, set_cookie, _) = sign_in(&router, "analyst", "hunter2").await?;
    let cookie = cookie_pair(set_cookie.as_deref());
    let step = IDLE - Duration::from_secs(60);
    let mut elapsed = Duration::ZERO;
    while elapsed + step < ABSOLUTE {
        tokio::time::advance(step).await;
        elapsed += step;
        let (status, _, _) = send(
            &router,
            studio_request(Method::GET, "/session", None, Some(&cookie)),
        )
        .await?;
        assert_eq!(status, StatusCode::OK, "after {elapsed:?}");
    }
    tokio::time::advance(ABSOLUTE - elapsed).await;
    let (status, _, _) = send(
        &router,
        studio_request(Method::GET, "/session", None, Some(&cookie)),
    )
    .await?;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    Ok(())
}

#[tokio::test]
async fn requests_without_the_marker_or_from_another_origin_are_refused() -> TestResult {
    let router = api();
    let sign_in_body =
        || Body::from(json!({ "user": "analyst", "password": "hunter2" }).to_string());
    let base = || {
        Request::builder()
            .method(Method::POST)
            .uri("/session")
            .header("host", HOST)
            .header(CONTENT_TYPE, "application/json")
    };
    let cases = [
        base().header("origin", ORIGIN).body(sign_in_body())?,
        base()
            .header("origin", "http://evil.example")
            .header("x-iceblink-request", "1")
            .body(sign_in_body())?,
        base()
            .header("x-iceblink-request", "1")
            .body(sign_in_body())?,
        Request::builder()
            .method(Method::DELETE)
            .uri("/session")
            .header("host", HOST)
            .header("origin", "http://evil.example")
            .header("x-iceblink-request", "1")
            .body(Body::empty())?,
    ];
    for request in cases {
        let (status, cookie, body) = send(&router, request).await?;
        assert_eq!(
            (status, error_code(&body)),
            (StatusCode::FORBIDDEN, "cross_site")
        );
        assert_eq!(cookie, None);
    }
    Ok(())
}

#[tokio::test]
async fn the_sixth_attempt_in_a_minute_is_refused_even_with_the_right_password() -> TestResult {
    let router = api();
    for attempt in 1..=5 {
        let (status, _, _) = sign_in(&router, "analyst", "wrong").await?;
        assert_eq!(status, StatusCode::UNAUTHORIZED, "attempt {attempt}");
    }
    let (status, cookie, body) = sign_in(&router, "analyst", "hunter2").await?;
    assert_eq!(
        (status, error_code(&body)),
        (StatusCode::TOO_MANY_REQUESTS, "too_many_attempts")
    );
    assert_eq!(cookie, None);
    Ok(())
}
