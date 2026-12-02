//! Studio's files in memory, keyed by their path under /studio/, each with its type, its caching
//! rule and any precompressed copies.

use std::collections::HashMap;

use axum::body::Bytes;

/// Vite names every file under assets/ by its content hash, so a cached copy never goes stale.
const IMMUTABLE: &str = "public, max-age=31536000, immutable";
/// Everything else, index.html above all, is checked with iceblink on every load.
const NO_CACHE: &str = "no-cache";

/// A precompressed copy's content coding.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Encoding {
    Brotli,
    Gzip,
}

impl Encoding {
    /// Best first: brotli files are smaller.
    const PREFERRED: [Self; 2] = [Self::Brotli, Self::Gzip];

    /// The file name suffix `studio/scripts/compress.mjs` writes.
    fn suffix(self) -> &'static str {
        match self {
            Self::Brotli => ".br",
            Self::Gzip => ".gz",
        }
    }

    /// The coding's name in Accept-Encoding and Content-Encoding.
    pub(crate) fn token(self) -> &'static str {
        match self {
            Self::Brotli => "br",
            Self::Gzip => "gzip",
        }
    }
}

/// One file Studio serves.
#[derive(Debug)]
pub(crate) struct Asset {
    pub(crate) content_type: &'static str,
    pub(crate) cache_control: &'static str,
    body: Bytes,
    brotli: Option<Bytes>,
    gzip: Option<Bytes>,
}

impl Asset {
    fn new(path: &str, body: Bytes) -> Self {
        let cache_control = if path.starts_with("assets/") {
            IMMUTABLE
        } else {
            NO_CACHE
        };
        Self {
            content_type: content_type(path),
            cache_control,
            body,
            brotli: None,
            gzip: None,
        }
    }

    /// Whether a precompressed copy exists, so the answer depends on Accept-Encoding.
    pub(crate) fn has_copies(&self) -> bool {
        self.brotli.is_some() || self.gzip.is_some()
    }

    /// The body to send to a client that sent `accept_encoding`: the best precompressed copy it
    /// accepts, and its coding, or the file itself.
    pub(crate) fn body_for(&self, accept_encoding: &str) -> (Option<Encoding>, Bytes) {
        for encoding in Encoding::PREFERRED {
            let copy = match encoding {
                Encoding::Brotli => &self.brotli,
                Encoding::Gzip => &self.gzip,
            };
            if let Some(copy) = copy.as_ref().filter(|_| accepts(accept_encoding, encoding)) {
                return (Some(encoding), copy.clone());
            }
        }
        (None, self.body.clone())
    }
}

/// Every file Studio serves, by its path under /studio/, such as `assets/index-AbC123.js`.
#[derive(Debug, Default)]
pub(crate) struct Assets {
    files: HashMap<String, Asset>,
}

impl Assets {
    /// Builds the set from paths and contents as they sit in studio/dist. `x.br` and `x.gz`
    /// become precompressed copies of `x`, never files of their own.
    pub(crate) fn from_files(files: impl IntoIterator<Item = (String, Bytes)>) -> Self {
        let mut copies = Vec::new();
        let mut assets = Self::default();
        for (path, body) in files {
            match compressed_copy_of(&path) {
                Some((original, encoding)) => copies.push((original.to_owned(), encoding, body)),
                None => {
                    let asset = Asset::new(&path, body);
                    assets.files.insert(path, asset);
                }
            }
        }
        for (original, encoding, body) in copies {
            if let Some(asset) = assets.files.get_mut(&original) {
                match encoding {
                    Encoding::Brotli => asset.brotli = Some(body),
                    Encoding::Gzip => asset.gzip = Some(body),
                }
            }
        }
        assets
    }

    /// The file at `path` under /studio/.
    pub(crate) fn get(&self, path: &str) -> Option<&Asset> {
        self.files.get(path)
    }
}

/// `assets/x.js.br` is the brotli copy of `assets/x.js`.
fn compressed_copy_of(path: &str) -> Option<(&str, Encoding)> {
    Encoding::PREFERRED.into_iter().find_map(|encoding| {
        path.strip_suffix(encoding.suffix())
            .map(|original| (original, encoding))
    })
}

/// The Content-Type for a file Vite writes, by its extension.
fn content_type(path: &str) -> &'static str {
    match path.rsplit_once('.').map(|(_, extension)| extension) {
        Some("html") => "text/html; charset=utf-8",
        Some("js" | "mjs") => "text/javascript; charset=utf-8",
        Some("css") => "text/css; charset=utf-8",
        Some("json" | "map") => "application/json",
        Some("txt") => "text/plain; charset=utf-8",
        Some("svg") => "image/svg+xml",
        Some("png") => "image/png",
        Some("jpg" | "jpeg") => "image/jpeg",
        Some("webp") => "image/webp",
        Some("ico") => "image/x-icon",
        Some("woff2") => "font/woff2",
        Some("woff") => "font/woff",
        _ => "application/octet-stream",
    }
}

/// Whether `accept_encoding`, an Accept-Encoding value, allows `encoding`: named with a weight
/// above zero, or covered by `*` with a weight above zero and not named (RFC 9110, 12.5.3).
pub(crate) fn accepts(accept_encoding: &str, encoding: Encoding) -> bool {
    let mut wildcard = false;
    for item in accept_encoding.split(',') {
        let mut parts = item.split(';');
        let name = parts.next().unwrap_or_default().trim();
        let allowed = !parts.any(|parameter| is_zero_weight(parameter.trim()));
        if name.eq_ignore_ascii_case(encoding.token()) {
            return allowed;
        }
        if name == "*" {
            wildcard = allowed;
        }
    }
    wildcard
}

/// `q=0`, `q=0.0`, `q=0.000`: the coding is refused.
fn is_zero_weight(parameter: &str) -> bool {
    let Some(weight) = parameter
        .strip_prefix("q=")
        .or_else(|| parameter.strip_prefix("Q="))
    else {
        return false;
    };
    weight.trim().strip_prefix('0').is_some_and(|rest| {
        rest.is_empty()
            || rest
                .strip_prefix('.')
                .is_some_and(|decimals| decimals.bytes().all(|digit| digit == b'0'))
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accept_encoding_is_read_as_rfc_9110_says() {
        // Accept-Encoding, then whether it accepts br and gzip.
        let cases: [(&str, bool, bool); 12] = [
            ("", false, false),
            ("identity", false, false),
            ("br", true, false),
            ("gzip, deflate, br, zstd", true, true),
            ("GZIP", false, true),
            ("br;q=0, gzip", false, true),
            ("br; q=0.000, gzip;q=0.5", false, true),
            ("br;q=0.1", true, false),
            ("*", true, true),
            ("*;q=0", false, false),
            ("*, br;q=0", false, true),
            ("gzip;q=0, *", true, false),
        ];
        for (header, brotli, gzip) in cases {
            assert_eq!(
                accepts(header, Encoding::Brotli),
                brotli,
                "br in {header:?}"
            );
            assert_eq!(accepts(header, Encoding::Gzip), gzip, "gzip in {header:?}");
        }
    }

    #[test]
    fn content_types_follow_the_extension() {
        let cases = [
            ("index.html", "text/html; charset=utf-8"),
            ("assets/index-AbC123.js", "text/javascript; charset=utf-8"),
            ("assets/index-AbC123.css", "text/css; charset=utf-8"),
            ("assets/mark-AbC123.svg", "image/svg+xml"),
            ("assets/font-AbC123.woff2", "font/woff2"),
            ("assets/no-extension", "application/octet-stream"),
        ];
        for (path, want) in cases {
            assert_eq!(content_type(path), want, "{path}");
        }
    }

    #[test]
    fn compressed_files_become_copies_of_their_original() {
        let file = |path: &str, body: &'static [u8]| (path.to_owned(), Bytes::from_static(body));
        let assets = Assets::from_files([
            file("assets/a.js", b"plain"),
            file("assets/a.js.br", b"brotli"),
            file("assets/a.js.gz", b"gzip"),
            file("assets/orphan.css.gz", b"no original"),
        ]);
        assert!(assets.get("assets/a.js.br").is_none());
        assert!(assets.get("assets/orphan.css").is_none());
        let script = assets.get("assets/a.js");
        assert!(script.is_some_and(Asset::has_copies));
        let bodies = script.map(|asset| {
            [
                asset.body_for("br, gzip"),
                asset.body_for("gzip"),
                asset.body_for(""),
            ]
        });
        assert_eq!(
            bodies,
            Some([
                (Some(Encoding::Brotli), Bytes::from_static(b"brotli")),
                (Some(Encoding::Gzip), Bytes::from_static(b"gzip")),
                (None, Bytes::from_static(b"plain")),
            ])
        );
    }
}
