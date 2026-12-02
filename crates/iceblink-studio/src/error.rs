//! What can go wrong while serving Studio.

use std::io;

/// Why Studio stopped serving.
#[derive(Debug, thiserror::Error)]
#[non_exhaustive]
pub enum StudioError {
    /// Accepting or serving connections failed.
    #[error("Studio's HTTP server failed: {source}")]
    Serve {
        /// What the operating system reported.
        #[source]
        source: io::Error,
    },
}
