//! Studio's routes, driven in memory with tower's `oneshot`: no socket and no files on disk.

use std::error::Error;

use axum::body::{Body, Bytes, to_bytes};
use axum::http::header::{
    ACCEPT_ENCODING, ALLOW, CACHE_CONTROL, CONTENT_ENCODING, CONTENT_TYPE, HeaderName, VARY,
};
use axum::http::{Method, Request, StatusCode};
use axum::response::Response;
use tower::ServiceExt;

use crate::assets::Assets;
use crate::auth::{ApiState, NoUsers};
use crate::headers::SECURITY_HEADERS;
use crate::router::{Site, router};

type TestResult = Result<(), Box<dyn Error>>;

const INDEX: &[u8] = b"<!doctype html><title>Iceblink Studio</title>";
const SCRIPT: &str = "/studio/assets/index-AbC123.js";
const IMMUTABLE: &str = "public, max-age=31536000, immutable";

/// A small studio/dist: the index and a script, each with brotli and gzip copies, a stylesheet
/// and an image.
fn studio() -> Site {
    let file = |path: &str, body: &'static [u8]| (path.to_owned(), Bytes::from_static(body));
    Site::Files(Assets::from_files([
        file("index.html", INDEX),
        file("index.html.br", b"index as brotli"),
        file("index.html.gz", b"index as gzip"),
        file("assets/index-AbC123.js", b"console.log('studio');"),
        file("assets/index-AbC123.js.br", b"script as brotli"),
        file("assets/index-AbC123.js.gz", b"script as gzip"),
        file("assets/index-AbC123.css", b"body{margin:0}"),
        file("assets/iceblink-mark-XyZ789.svg", b"<svg/>"),
    ]))
}

async fn send(
    site: Site,
    method: Method,
    path: &str,
    accept_encoding: Option<&str>,
) -> Result<Response, Box<dyn Error>> {
    let mut request = Request::builder().method(method).uri(path);
    if let Some(accept_encoding) = accept_encoding {
        request = request.header(ACCEPT_ENCODING, accept_encoding);
    }
    let api = ApiState::new(std::sync::Arc::new(NoUsers), "9.9.9-test", false);
    Ok(router(site, api)
        .oneshot(request.body(Body::empty())?)
        .await?)
}

async fn get(path: &str) -> Result<Response, Box<dyn Error>> {
    send(studio(), Method::GET, path, None).await
}

fn header(response: &Response, name: HeaderName) -> Option<&str> {
    response.headers().get(name)?.to_str().ok()
}

async fn body(response: Response) -> Result<Bytes, Box<dyn Error>> {
    Ok(to_bytes(response.into_body(), 1 << 20).await?)
}

#[tokio::test]
async fn index_is_served_with_no_cache() -> TestResult {
    for path in ["/studio", "/studio/", "/studio/index.html"] {
        let response = get(path).await?;
        assert_eq!(response.status(), StatusCode::OK, "{path}");
        assert_eq!(
            header(&response, CONTENT_TYPE),
            Some("text/html; charset=utf-8"),
            "{path}"
        );
        assert_eq!(header(&response, CACHE_CONTROL), Some("no-cache"), "{path}");
        assert_eq!(body(response).await?, INDEX, "{path}");
    }
    Ok(())
}

#[tokio::test]
async fn hashed_asset_is_immutable_with_its_mime_type() -> TestResult {
    let cases = [
        (SCRIPT, "text/javascript; charset=utf-8"),
        ("/studio/assets/index-AbC123.css", "text/css; charset=utf-8"),
        ("/studio/assets/iceblink-mark-XyZ789.svg", "image/svg+xml"),
    ];
    for (path, content_type) in cases {
        let response = get(path).await?;
        assert_eq!(response.status(), StatusCode::OK, "{path}");
        assert_eq!(
            header(&response, CONTENT_TYPE),
            Some(content_type),
            "{path}"
        );
        assert_eq!(header(&response, CACHE_CONTROL), Some(IMMUTABLE), "{path}");
    }
    Ok(())
}

#[tokio::test]
async fn client_routes_get_the_index() -> TestResult {
    for path in [
        "/studio/sql",
        "/studio/catalog/sales/orders",
        "/studio/queries?status=failed",
    ] {
        let response = get(path).await?;
        assert_eq!(response.status(), StatusCode::OK, "{path}");
        assert_eq!(header(&response, CACHE_CONTROL), Some("no-cache"), "{path}");
        assert_eq!(body(response).await?, INDEX, "{path}");
    }
    Ok(())
}

#[tokio::test]
async fn missing_asset_is_not_found_rather_than_the_index() -> TestResult {
    for path in [
        "/studio/assets/index-Gone99.js",
        "/studio/assets/index-AbC123.js.br",
    ] {
        let response = get(path).await?;
        assert_eq!(response.status(), StatusCode::NOT_FOUND, "{path}");
        assert_ne!(body(response).await?, INDEX, "{path}");
    }
    Ok(())
}

#[tokio::test]
async fn paths_outside_studio_and_unknown_api_paths_are_not_found() -> TestResult {
    for path in ["/", "/favicon.ico", "/studiox"] {
        let response = get(path).await?;
        assert_eq!(response.status(), StatusCode::NOT_FOUND, "{path}");
        assert_eq!(
            header(&response, CONTENT_TYPE),
            Some("text/plain; charset=utf-8"),
            "{path}"
        );
    }
    for path in [
        "/studio/api",
        "/studio/api/v2/version",
        "/studio/api/v1/nope",
    ] {
        let response = get(path).await?;
        assert_eq!(response.status(), StatusCode::NOT_FOUND, "{path}");
        assert_eq!(
            header(&response, CONTENT_TYPE),
            Some("application/json"),
            "{path}"
        );
        assert_eq!(header(&response, CACHE_CONTROL), Some("no-store"), "{path}");
        let text = String::from_utf8(body(response).await?.to_vec())?;
        assert!(text.contains(r#""code":"not_found""#), "{path}: {text}");
    }
    Ok(())
}

#[tokio::test]
async fn precompressed_copies_are_served_when_the_client_accepts_them() -> TestResult {
    let cases: [(Option<&str>, Option<&str>, &[u8]); 5] = [
        (
            Some("gzip, deflate, br, zstd"),
            Some("br"),
            b"script as brotli",
        ),
        (Some("gzip"), Some("gzip"), b"script as gzip"),
        (Some("br;q=0, gzip"), Some("gzip"), b"script as gzip"),
        (Some("identity"), None, b"console.log('studio');"),
        (None, None, b"console.log('studio');"),
    ];
    for (accept_encoding, encoding, expected) in cases {
        let response = send(studio(), Method::GET, SCRIPT, accept_encoding).await?;
        assert_eq!(response.status(), StatusCode::OK, "{accept_encoding:?}");
        assert_eq!(
            header(&response, CONTENT_ENCODING),
            encoding,
            "{accept_encoding:?}"
        );
        assert_eq!(
            header(&response, VARY),
            Some("accept-encoding"),
            "{accept_encoding:?}"
        );
        assert_eq!(
            header(&response, CONTENT_TYPE),
            Some("text/javascript; charset=utf-8"),
            "{accept_encoding:?}"
        );
        assert_eq!(body(response).await?, expected, "{accept_encoding:?}");
    }
    Ok(())
}

#[tokio::test]
async fn version_reports_the_running_iceblink_as_json() -> TestResult {
    let response = get("/studio/api/v1/version").await?;
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(header(&response, CONTENT_TYPE), Some("application/json"));
    assert_eq!(header(&response, CACHE_CONTROL), Some("no-store"));
    assert_eq!(
        body(response).await?,
        r#"{"version":"9.9.9-test"}"#.as_bytes()
    );
    Ok(())
}

#[tokio::test]
async fn only_get_and_head_are_answered() -> TestResult {
    let head = send(studio(), Method::HEAD, "/studio/sql", None).await?;
    assert_eq!(head.status(), StatusCode::OK);
    for path in ["/studio/", SCRIPT] {
        let response = send(studio(), Method::POST, path, None).await?;
        assert_eq!(response.status(), StatusCode::METHOD_NOT_ALLOWED, "{path}");
        assert!(header(&response, ALLOW).is_some(), "{path}");
    }
    Ok(())
}

#[tokio::test]
async fn a_wrong_method_on_an_api_endpoint_answers_405_in_the_error_format() -> TestResult {
    let request = Request::builder()
        .method(Method::POST)
        .uri("/studio/api/v1/version")
        .header("host", "127.0.0.1:8123")
        .header("origin", "http://127.0.0.1:8123")
        .header("x-iceblink-request", "1")
        .body(Body::empty())?;
    let api = ApiState::new(std::sync::Arc::new(NoUsers), "9.9.9-test", false);
    let response = router(studio(), api).oneshot(request).await?;
    assert_eq!(response.status(), StatusCode::METHOD_NOT_ALLOWED);
    assert!(header(&response, ALLOW).is_some_and(|allow| allow.contains("GET")));
    assert_eq!(header(&response, CACHE_CONTROL), Some("no-store"));
    let text = String::from_utf8(body(response).await?.to_vec())?;
    assert!(text.contains(r#""code":"method_not_allowed""#), "{text}");
    Ok(())
}

#[tokio::test]
async fn security_headers_are_on_every_answer_errors_included() -> TestResult {
    let missing = || Site::Missing("This iceblink was built without Studio.");
    let cases = [
        (studio(), Method::GET, "/studio/"),
        (studio(), Method::GET, SCRIPT),
        (studio(), Method::GET, "/studio/sql"),
        (studio(), Method::GET, "/studio/api/v1/version"),
        (studio(), Method::GET, "/studio/assets/index-Gone99.js"),
        (studio(), Method::GET, "/studio/api/v1/nope"),
        (studio(), Method::GET, "/elsewhere"),
        (studio(), Method::POST, "/studio/"),
        (studio(), Method::DELETE, "/studio/api/v1/version"),
        (missing(), Method::GET, "/studio"),
        (missing(), Method::GET, "/studio/api/v1/version"),
    ];
    for (site, method, path) in cases {
        let label = format!("{method} {path}");
        let response = send(site, method, path, None).await?;
        for (name, value) in SECURITY_HEADERS {
            assert_eq!(
                response.headers().get(name).and_then(|v| v.to_str().ok()),
                Some(value),
                "{name} on {label} ({})",
                response.status()
            );
        }
    }
    Ok(())
}

#[tokio::test]
async fn a_build_without_studio_files_says_so_at_every_studio_path() -> TestResult {
    let problem = "This iceblink was built without Studio.";
    for path in ["/studio", "/studio/sql", "/studio/api/v1/version"] {
        let response = send(Site::Missing(problem), Method::GET, path, None).await?;
        assert_eq!(response.status(), StatusCode::NOT_FOUND, "{path}");
        assert_eq!(
            body(response).await?,
            format!("{problem}\n").as_bytes(),
            "{path}"
        );
    }
    Ok(())
}

#[cfg(not(feature = "bundle"))]
#[tokio::test]
async fn without_the_feature_studio_answers_404_saying_how_to_get_it() -> TestResult {
    use crate::bundle::{Bundle, site};

    assert_eq!(Bundle::current(), Bundle::NotInBuild);
    let response = send(site(), Method::GET, "/studio", None).await?;
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
    let text = String::from_utf8(body(response).await?.to_vec())?;
    assert!(text.contains("built without Studio"), "{text}");
    assert!(text.contains("--features studio"), "{text}");
    Ok(())
}
