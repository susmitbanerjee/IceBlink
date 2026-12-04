import { ApiError, isErrorBody } from "./ApiError";
import type { StudioApi, TableName } from "./StudioApi";
import { signInPath } from "./signIn";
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

/** Studio's API, under Studio's own origin. */
const API_ROOT = "/studio/api/v1/";

/** How HttpApi reaches the network and the page; tests replace each. */
export interface HttpApiOptions {
  readonly fetch?: typeof fetch;
  /** The page's origin; requests never leave it. */
  readonly origin?: string;
  /** The current path and query, to return to after signing in. */
  readonly currentPath?: () => string;
  /** Called when the session has ended; the default goes to the sign-in page. */
  readonly onSignedOut?: (signInUrl: string) => void;
}

interface Call {
  readonly method?: "GET" | "POST" | "PUT" | "DELETE";
  readonly query?: Readonly<Record<string, string | number | null | undefined>>;
  readonly body?: unknown;
  readonly signal?: AbortSignal | undefined;
}

/** Studio's API over HTTP, as the signed-in person, from Studio's own page. */
export class HttpApi implements StudioApi {
  readonly #fetch: typeof fetch;
  readonly #origin: string;
  readonly #currentPath: () => string;
  readonly #onSignedOut: (signInUrl: string) => void;

  constructor(options: HttpApiOptions = {}) {
    this.#fetch = options.fetch ?? ((input, init) => fetch(input, init));
    this.#origin = options.origin ?? window.location.origin;
    this.#currentPath =
      options.currentPath ?? (() => `${window.location.pathname}${window.location.search}`);
    this.#onSignedOut = options.onSignedOut ?? ((url) => window.location.assign(url));
  }

  version = (signal?: AbortSignal) => this.#call<VersionResponse>(["version"], { signal });
  signIn = (request: SignInRequest, signal?: AbortSignal) =>
    this.#call<SessionResponse>(["session"], { method: "POST", body: request, signal });
  session = (signal?: AbortSignal) => this.#call<SessionResponse>(["session"], { signal });
  signOut = (signal?: AbortSignal) => this.#call<void>(["session"], { method: "DELETE", signal });
  overview = (window: OverviewWindow, signal?: AbortSignal) =>
    this.#call<OverviewResponse>(["overview"], { query: { window }, signal });
  catalog = (signal?: AbortSignal) => this.#call<CatalogResponse>(["catalog"], { signal });
  table = (name: TableName, signal?: AbortSignal) =>
    this.#call<TableSummary>(tablePath(name), { signal });
  snapshots = (name: TableName, signal?: AbortSignal) =>
    this.#call<SnapshotsResponse>([...tablePath(name), "snapshots"], { signal });
  files = (name: TableName, signal?: AbortSignal) =>
    this.#call<FilesResponse>([...tablePath(name), "files"], { signal });
  columns = (name: TableName, signal?: AbortSignal) =>
    this.#call<ColumnsResponse>([...tablePath(name), "columns"], { signal });
  preview = (name: TableName, signal?: AbortSignal) =>
    this.#call<PreviewResponse>([...tablePath(name), "preview"], { signal });
  queries = (filters: Partial<QueryFilters>, signal?: AbortSignal) =>
    this.#call<QueryList>(["queries"], { query: filters, signal });
  query = (id: string, signal?: AbortSignal) =>
    this.#call<QueryDetail>(["queries", id], { signal });
  runSql = (request: SqlRequest, signal?: AbortSignal) =>
    this.#call<SqlResult>(["sql"], { method: "POST", body: request, signal });
  cancelSql = (queryId: string, signal?: AbortSignal) =>
    this.#call<CancelResult>(["sql", queryId, "cancel"], { method: "POST", signal });
  notebooks = (signal?: AbortSignal) => this.#call<NotebookList>(["notebooks"], { signal });
  notebook = (id: string, signal?: AbortSignal) =>
    this.#call<Notebook>(["notebooks", id], { signal });
  saveNotebook = (id: string, notebook: NotebookSave, signal?: AbortSignal) =>
    this.#call<Notebook>(["notebooks", id], { method: "PUT", body: notebook, signal });
  deleteNotebook = (id: string, signal?: AbortSignal) =>
    this.#call<void>(["notebooks", id], { method: "DELETE", signal });
  access = (signal?: AbortSignal) => this.#call<AccessMatrix>(["access"], { signal });
  testAccess = (request: AccessTest, signal?: AbortSignal) =>
    this.#call<AccessTestResult>(["access", "test"], { method: "POST", body: request, signal });
  connect = (signal?: AbortSignal) => this.#call<ConnectInfo>(["connect"], { signal });

  /** The URL of an endpoint, each path segment encoded, with the query's set values. */
  url(segments: readonly string[], query: Call["query"] = {}): URL {
    const path = segments.map((segment) => encodeURIComponent(segment)).join("/");
    const url = new URL(`${API_ROOT}${path}`, this.#origin);
    for (const [key, value] of Object.entries(query)) {
      if (value !== null && value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
    return url;
  }

  async #call<T>(segments: readonly string[], call: Call): Promise<T> {
    const method = call.method ?? "GET";
    const headers: Record<string, string> = { Accept: "application/json" };
    if (method !== "GET") {
      headers["X-Iceblink-Request"] = "1";
    }
    if (call.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    const response = await this.#fetch(this.url(segments, call.query), {
      method,
      headers,
      credentials: "same-origin",
      ...(call.body === undefined ? {} : { body: JSON.stringify(call.body) }),
      ...(call.signal === undefined ? {} : { signal: call.signal }),
    });
    if (response.ok) {
      // The server's answers are generated from the same Rust types as types.gen.ts.
      return (response.status === 204 ? undefined : await response.json()) as T;
    }
    throw await this.#failure(response);
  }

  async #failure(response: Response): Promise<ApiError> {
    const body: unknown = await response.json().catch(() => undefined);
    if (!isErrorBody(body)) {
      return new ApiError(response.status, {
        code: "internal",
        message: `Studio's API answered ${response.status} without saying why.`,
        fix: "Check that iceblink is running and reachable, then reload.",
        requestId: "",
      });
    }
    if (body.error.code === "not_signed_in") {
      this.#onSignedOut(signInPath(this.#currentPath()));
    }
    return new ApiError(response.status, body.error);
  }
}

function tablePath(name: TableName): string[] {
  return ["tables", name.namespace, name.table];
}
