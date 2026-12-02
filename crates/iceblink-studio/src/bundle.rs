//! What this build carries of Studio: its files from studio/dist, or why it has none.

use axum::body::Bytes;

use crate::assets::Assets;
use crate::router::Site;

/// Why /studio answers 404 in a debug build made with the studio feature before studio/dist.
const NOT_BUILT: &str = "Studio isn't built: this iceblink was compiled before studio/dist \
                         existed. Run make studio-build, then rebuild iceblink with --features \
                         studio.";

/// Why /studio answers 404 in a build without the studio feature.
const NOT_IN_BUILD: &str = "This iceblink was built without Studio. Run make studio-build, then \
                            cargo build --release --features studio.";

/// Whether this binary carries Studio's files, and if not, why not.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub enum Bundle {
    /// Studio's files are in this binary.
    Bundled,
    /// Built with the studio feature before `make studio-build`. Only debug builds get this far:
    /// release builds refuse to compile.
    NotBuilt,
    /// Built without the studio feature.
    NotInBuild,
}

impl Bundle {
    /// What this binary carries.
    pub fn current() -> Self {
        if !cfg!(feature = "bundle") {
            Self::NotInBuild
        } else if bundled_files().iter().any(|(path, _)| path == "index.html") {
            Self::Bundled
        } else {
            Self::NotBuilt
        }
    }

    /// Why /studio answers 404 and what to do about it, when Studio's files aren't here.
    pub fn problem(self) -> Option<&'static str> {
        match self {
            Self::Bundled => None,
            Self::NotBuilt => Some(NOT_BUILT),
            Self::NotInBuild => Some(NOT_IN_BUILD),
        }
    }
}

/// What Studio serves in this build: its files, or the reason there are none.
pub(crate) fn site() -> Site {
    match Bundle::current().problem() {
        None => Site::Files(Assets::from_files(bundled_files())),
        Some(problem) => Site::Missing(problem),
    }
}

/// studio/dist, embedded when this crate was compiled. debug-embed embeds it in debug builds
/// too, so Iceblink never reads these files from disk.
#[cfg(feature = "bundle")]
#[derive(rust_embed::RustEmbed)]
#[folder = "../../studio/dist/"]
#[allow_missing = true]
struct Dist;

/// Every embedded file, by its path under studio/dist.
#[cfg(feature = "bundle")]
fn bundled_files() -> Vec<(String, Bytes)> {
    use std::borrow::Cow;

    Dist::iter()
        .filter_map(|path| {
            let body = match Dist::get(&path)?.data {
                Cow::Borrowed(bytes) => Bytes::from_static(bytes),
                Cow::Owned(bytes) => Bytes::from(bytes),
            };
            Some((path.into_owned(), body))
        })
        .collect()
}

#[cfg(not(feature = "bundle"))]
fn bundled_files() -> Vec<(String, Bytes)> {
    Vec::new()
}
