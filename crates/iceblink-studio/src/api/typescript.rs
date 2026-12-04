//! Writes studio/src/api/types.gen.ts from the Rust types, and fails when the committed file
//! differs. Run `UPDATE_GOLDEN=1 cargo nextest run -p iceblink-studio` to rewrite it; CI fails
//! on any diff because this test runs there.

use std::path::PathBuf;

use ts_rs::{Config, TS};

use super::error::{ErrorBody, ErrorCode, ErrorDetail};
use super::types::*;

const GENERATED: &str = "../../studio/src/api/types.gen.ts";

const HEADER: &str = "// Generated from crates/iceblink-studio/src/api by its tests. Don't edit it: change the\n\
                      // Rust types, run UPDATE_GOLDEN=1 cargo nextest run -p iceblink-studio,\n\
                      // and review the diff.\n";

fn declaration<T: TS>(config: &Config) -> String {
    format!(
        "\n{}export {}\n",
        T::docs().unwrap_or_default(),
        T::decl(config)
    )
}

/// Every type, in the order a reader meets them: scalars, shared shapes, then by endpoint.
fn declarations(config: &Config) -> Vec<String> {
    vec![
        declaration::<Int64>(config),
        declaration::<Uint64>(config),
        declaration::<SafeInt>(config),
        declaration::<Decimal>(config),
        declaration::<Timestamp>(config),
        declaration::<ErrorBody>(config),
        declaration::<ErrorDetail>(config),
        declaration::<ErrorCode>(config),
        declaration::<VersionResponse>(config),
        declaration::<SignInRequest>(config),
        declaration::<SessionResponse>(config),
        declaration::<ClientKind>(config),
        declaration::<QueryStatus>(config),
        declaration::<TableRef>(config),
        declaration::<QuerySummary>(config),
        declaration::<TableRead>(config),
        declaration::<Timing>(config),
        declaration::<Receipt>(config),
        declaration::<ResultColumn>(config),
        declaration::<Cell>(config),
        declaration::<OverviewWindow>(config),
        declaration::<OverviewQuery>(config),
        declaration::<OverviewResponse>(config),
        declaration::<InstanceSummary>(config),
        declaration::<OverviewMetrics>(config),
        declaration::<TableFreshness>(config),
        declaration::<ClientActivity>(config),
        declaration::<CatalogResponse>(config),
        declaration::<NamespaceNode>(config),
        declaration::<TableNode>(config),
        declaration::<SnapshotOperation>(config),
        declaration::<Snapshot>(config),
        declaration::<PartitionField>(config),
        declaration::<TableSummary>(config),
        declaration::<SnapshotsResponse>(config),
        declaration::<FilesResponse>(config),
        declaration::<Histogram>(config),
        declaration::<TopValue>(config),
        declaration::<ColumnProfile>(config),
        declaration::<ColumnsResponse>(config),
        declaration::<PreviewResponse>(config),
        declaration::<QueryRange>(config),
        declaration::<QueryFilters>(config),
        declaration::<QueryList>(config),
        declaration::<QueryDetail>(config),
        declaration::<QueryError>(config),
        declaration::<SqlRequest>(config),
        declaration::<SqlResult>(config),
        declaration::<CancelResult>(config),
        declaration::<NotebookSummary>(config),
        declaration::<NotebookList>(config),
        declaration::<NotebookCell>(config),
        declaration::<Notebook>(config),
        declaration::<NotebookSave>(config),
        declaration::<PrincipalKind>(config),
        declaration::<Grant>(config),
        declaration::<AccessMatrix>(config),
        declaration::<AccessTest>(config),
        declaration::<AccessTestResult>(config),
        declaration::<ConnectionDetails>(config),
        declaration::<ConnectInfo>(config),
    ]
}

/// studio/src/api/types.gen.ts as the types say it should be. Trailing spaces are dropped, so an
/// editor that trims them on save leaves the file matching.
fn typescript() -> String {
    let text = [HEADER.to_owned(), declarations(&Config::new()).concat()].concat();
    text.lines()
        .map(|line| format!("{}\n", line.trim_end()))
        .collect()
}

#[test]
fn studio_api_types_match_the_rust_types() -> Result<(), std::io::Error> {
    let path = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join(GENERATED);
    let expected = typescript();
    if std::env::var("UPDATE_GOLDEN").as_deref() == Ok("1") {
        std::fs::write(&path, &expected)?;
    }
    assert_eq!(
        std::fs::read_to_string(&path)?,
        expected,
        "{} is out of date: run UPDATE_GOLDEN=1 cargo nextest run -p iceblink-studio",
        path.display()
    );
    Ok(())
}

#[test]
fn every_type_is_declared_once() {
    let config = Config::new();
    let names: Vec<String> = declarations(&config)
        .iter()
        .filter_map(|text| {
            text.split("export type ")
                .nth(1)?
                .split([' ', '<'])
                .next()
                .map(str::to_owned)
        })
        .collect();
    let mut unique = names.clone();
    unique.sort();
    unique.dedup();
    assert_eq!(unique.len(), names.len(), "{names:?}");
}
