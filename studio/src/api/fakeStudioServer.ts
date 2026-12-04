import { ApiError } from "./ApiError";
import { FixtureApi } from "./FixtureApi";
import type { StudioApi } from "./StudioApi";
import type {
  AccessTest,
  ErrorDetail,
  NotebookSave,
  QueryFilters,
  SignInRequest,
  SqlRequest,
} from "./types.gen";

/** One endpoint: its method, its path under /studio/api/v1 as a pattern, and what it does. */
/** Bodies are cast to the generated request types: the fake trusts them, as tests send them. */
type Route = readonly [
  string,
  RegExp,
  (api: StudioApi, match: string[], body: unknown, url: URL) => Promise<unknown>,
];

const tableName = (match: string[]) => ({ namespace: match[1] ?? "", table: match[2] ?? "" });

/** GET /queries' query string as iceblink reads it: every value text except the minimum time. */
function queryFilters(params: URLSearchParams): Partial<QueryFilters> {
  const { minMs, ...text } = Object.fromEntries(params);
  return minMs === undefined ? text : { ...text, minMs: Number(minMs) };
}

const ROUTES: readonly Route[] = [
  ["GET", /^version$/, (api) => api.version()],
  ["POST", /^session$/, (api, _, body) => api.signIn(body as SignInRequest)],
  ["GET", /^session$/, (api) => api.session()],
  ["DELETE", /^session$/, (api) => api.signOut()],
  [
    "GET",
    /^overview$/,
    (api, _, __, url) => api.overview(url.searchParams.get("window") === "1h" ? "1h" : "24h"),
  ],
  ["GET", /^catalog$/, (api) => api.catalog()],
  ["GET", /^tables\/([^/]+)\/([^/]+)$/, (api, match) => api.table(tableName(match))],
  ["GET", /^tables\/([^/]+)\/([^/]+)\/snapshots$/, (api, match) => api.snapshots(tableName(match))],
  ["GET", /^tables\/([^/]+)\/([^/]+)\/files$/, (api, match) => api.files(tableName(match))],
  ["GET", /^tables\/([^/]+)\/([^/]+)\/columns$/, (api, match) => api.columns(tableName(match))],
  ["GET", /^tables\/([^/]+)\/([^/]+)\/preview$/, (api, match) => api.preview(tableName(match))],
  ["GET", /^queries$/, (api, _, __, url) => api.queries(queryFilters(url.searchParams))],
  ["GET", /^queries\/([^/]+)$/, (api, match) => api.query(match[1] ?? "")],
  ["POST", /^sql$/, (api, _, body) => api.runSql(body as SqlRequest)],
  ["POST", /^sql\/([^/]+)\/cancel$/, (api, match) => api.cancelSql(match[1] ?? "")],
  ["GET", /^notebooks$/, (api) => api.notebooks()],
  ["GET", /^notebooks\/([^/]+)$/, (api, match) => api.notebook(match[1] ?? "")],
  [
    "PUT",
    /^notebooks\/([^/]+)$/,
    (api, match, body) => api.saveNotebook(match[1] ?? "", body as NotebookSave),
  ],
  ["DELETE", /^notebooks\/([^/]+)$/, (api, match) => api.deleteNotebook(match[1] ?? "")],
  ["GET", /^access$/, (api) => api.access()],
  ["POST", /^access\/test$/, (api, _, body) => api.testAccess(body as AccessTest)],
  ["GET", /^connect$/, (api) => api.connect()],
];

function errorResponse(status: number, detail: ErrorDetail): Response {
  return Response.json({ error: detail }, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * A fetch that answers as iceblink's Studio API would, from `api` (the fixtures by default):
 * the same paths and methods, the CSRF marker required on every non-GET, the error body on every
 * failure, and 204 for answers without a body. Records each request for tests to inspect.
 */
export function fakeStudioServer(api: StudioApi = new FixtureApi()) {
  const requests: Request[] = [];
  const serve = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request = new Request(input, init);
    requests.push(request.clone());
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/studio\/api\/v1\//, "");
    if (request.method !== "GET" && request.headers.get("X-Iceblink-Request") !== "1") {
      return errorResponse(403, {
        code: "cross_site",
        message: "Studio refused a request that didn't come from Studio's own page.",
        fix: "Send X-Iceblink-Request: 1.",
        requestId: "fake",
      });
    }
    const route = ROUTES.map(
      ([method, pattern, handle]) => [method, path.match(pattern), handle] as const,
    ).find(([method, match]) => method === request.method && match !== null);
    if (route === undefined) {
      return errorResponse(404, {
        code: "not_found",
        message: "Studio's API has no endpoint at this path.",
        fix: "Reload.",
        requestId: "fake",
      });
    }
    const [, match, handle] = route;
    const decoded = [...(match ?? [])].map((part) => decodeURIComponent(part));
    const body: unknown =
      request.method === "GET" ? undefined : await request.json().catch(() => undefined);
    try {
      const result = await handle(api, decoded, body, url);
      return result === undefined ? new Response(null, { status: 204 }) : Response.json(result);
    } catch (error) {
      if (error instanceof ApiError) {
        return errorResponse(error.status, {
          code: error.code,
          message: error.message,
          fix: error.fix,
          requestId: error.requestId,
        });
      }
      throw error;
    }
  };
  return { fetch: serve as typeof fetch, requests };
}
