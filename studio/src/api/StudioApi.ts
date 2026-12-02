import type {
  AccessMatrix,
  AccessTest,
  AccessTestResult,
  CancelResult,
  CatalogResponse,
  ColumnsResponse,
  ConnectInfo,
  FilesResponse,
  Notebook,
  NotebookList,
  NotebookSave,
  OverviewResponse,
  OverviewWindow,
  PreviewResponse,
  QueryDetail,
  QueryFilters,
  QueryList,
  SessionResponse,
  SignInRequest,
  SnapshotsResponse,
  SqlRequest,
  SqlResult,
  TableSummary,
  VersionResponse,
} from "./types.gen";

/** A table by namespace and name, as the table endpoints take it. */
export interface TableName {
  readonly namespace: string;
  readonly table: string;
}

/**
 * Studio's API, one method per endpoint (docs/studio-api.md). HttpApi talks to iceblink;
 * FixtureApi answers from src/fixtures for dev and tests. Every method rejects with an ApiError.
 */
export interface StudioApi {
  version(signal?: AbortSignal): Promise<VersionResponse>;
  signIn(request: SignInRequest, signal?: AbortSignal): Promise<SessionResponse>;
  session(signal?: AbortSignal): Promise<SessionResponse>;
  signOut(signal?: AbortSignal): Promise<void>;
  overview(window: OverviewWindow, signal?: AbortSignal): Promise<OverviewResponse>;
  catalog(signal?: AbortSignal): Promise<CatalogResponse>;
  table(name: TableName, signal?: AbortSignal): Promise<TableSummary>;
  snapshots(name: TableName, signal?: AbortSignal): Promise<SnapshotsResponse>;
  files(name: TableName, signal?: AbortSignal): Promise<FilesResponse>;
  columns(name: TableName, signal?: AbortSignal): Promise<ColumnsResponse>;
  preview(name: TableName, signal?: AbortSignal): Promise<PreviewResponse>;
  queries(filters: Partial<QueryFilters>, signal?: AbortSignal): Promise<QueryList>;
  query(id: string, signal?: AbortSignal): Promise<QueryDetail>;
  runSql(request: SqlRequest, signal?: AbortSignal): Promise<SqlResult>;
  cancelSql(queryId: string, signal?: AbortSignal): Promise<CancelResult>;
  notebooks(signal?: AbortSignal): Promise<NotebookList>;
  notebook(id: string, signal?: AbortSignal): Promise<Notebook>;
  saveNotebook(id: string, notebook: NotebookSave, signal?: AbortSignal): Promise<Notebook>;
  deleteNotebook(id: string, signal?: AbortSignal): Promise<void>;
  access(signal?: AbortSignal): Promise<AccessMatrix>;
  testAccess(request: AccessTest, signal?: AbortSignal): Promise<AccessTestResult>;
  connect(signal?: AbortSignal): Promise<ConnectInfo>;
}

/** The most rows POST /sql returns at once. */
export const MAX_SQL_ROWS = 10_000;
