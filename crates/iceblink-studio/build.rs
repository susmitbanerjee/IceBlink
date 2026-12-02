//! Tells the crate whether studio/dist is built, so a release build with the bundle feature can
//! refuse to build without it (see src/lib.rs and docs/adr/0016-studio-stack.md).

#![allow(
    clippy::print_stdout,
    reason = "Cargo reads build script instructions from stdout"
)]

use std::path::PathBuf;

fn main() {
    println!("cargo::rustc-check-cfg=cfg(studio_dist_missing)");
    if std::env::var_os("CARGO_FEATURE_BUNDLE").is_none() {
        println!("cargo::rerun-if-changed=build.rs");
        return;
    }
    let dist = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../studio/dist");
    // While dist is missing this makes Cargo rerun the script on every build, which is how it
    // notices `make studio-build` creating it.
    println!("cargo::rerun-if-changed={}", dist.display());
    if !dist.join("index.html").exists() {
        println!("cargo::rustc-cfg=studio_dist_missing");
        println!(
            "cargo::warning=Studio isn't built, so this debug build answers 404 at /studio. \
             Run make studio-build."
        );
    }
}
