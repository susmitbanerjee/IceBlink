import * as fixture from "../fixtures/fixtures.gen";
import { ApiError } from "./ApiError";
import { MAX_SQL_ROWS, type StudioApi, type TableName } from "./StudioApi";
import type { ErrorCode, Notebook, NotebookSave, QueryFilters } from "./types.gen";

/** Shows up in dist only if fixture code leaked into a release build (scripts/check-dist.mjs). */
export const FIXTURE_MARKER = "Studio fixture data";

const STATUS: Readonly<Record<ErrorCode, number>> = {
  bad_request: 400,
  not_signed_in: 401,
  wrong_credentials: 401,
  forbidden: 403,
  cross_site: 403,
  not_found: 404,
  method_not_allowed: 405,
  timeout: 408,
  too_large: 413,
  too_many_attempts: 429,
  internal: 500,
};

function fail(code: ErrorCode, message: string, fix: string): Promise<never> {
  return Promise.reject(new ApiError(STATUS[code], { code, message, fix, requestId: "fixture" }));
}

/** A copy, so callers can't change the fixtures under each other. */
function answer<T>(value: T): Promise<T> {
  return Promise.resolve(structuredClone(value));
}

function isSalesOrders(name: TableName): boolean {
  return name.namespace === "sales" && name.table === "orders";
}

function noTable(name: TableName): Promise<never> {
  return fail(
    "not_found",
    `There is no table ${name.namespace}.${name.table}, or you can't see it.`,
    "Check the name in the catalog tree, or ask an admin for a grant.",
  );
}

/**
 * Studio's API answered from src/fixtures, following the design's story (acme-prod, sales.orders
 * at snapshot 8841). For dev and tests only: VITE_API=fixtures selects it, and release builds
 * leave it out. Its sign-in takes any user name with any non-empty password.
 */
export class FixtureApi implements StudioApi {
  readonly marker = FIXTURE_MARKER;
  #signedIn = true;
  readonly #notebooks = new Map<string, Notebook>([
    [fixture.weeklyRevenue.id, fixture.weeklyRevenue],
  ]);

  version = () => answer(fixture.version);

  signIn = ({ user, password }: { user: string; password: string }) => {
    if (user === "" || password === "") {
      return fail(
        "wrong_credentials",
        "Wrong user name or password",
        "Use the same user name and password as for psql.",
      );
    }
    this.#signedIn = true;
    return answer({ ...fixture.session, user });
  };

  session = () =>
    this.#signedIn
      ? answer(fixture.session)
      : fail("not_signed_in", "You aren't signed in, or your session ended.", "Sign in again.");

  signOut = () => {
    this.#signedIn = false;
    return Promise.resolve();
  };

  overview = (window: "1h" | "24h") =>
    answer(window === "1h" ? fixture.overviewHour : fixture.overviewDay);
  catalog = () => answer(fixture.catalog);
  table = (name: TableName) => (isSalesOrders(name) ? answer(fixture.salesOrders) : noTable(name));
  snapshots = (name: TableName) =>
    isSalesOrders(name) ? answer(fixture.salesOrdersSnapshots) : noTable(name);
  files = (name: TableName) =>
    isSalesOrders(name) ? answer(fixture.salesOrdersFiles) : noTable(name);
  columns = (name: TableName) =>
    isSalesOrders(name) ? answer(fixture.salesOrdersColumns) : noTable(name);
  preview = (name: TableName) =>
    isSalesOrders(name) ? answer(fixture.salesOrdersPreview) : noTable(name);

  queries = (filters: Partial<QueryFilters>) =>
    answer({
      ...fixture.queries,
      queries: fixture.queries.queries.filter(
        (query) =>
          (filters.status == null || query.status === filters.status) &&
          (filters.client == null || query.client === filters.client) &&
          (filters.principal == null || query.principal === filters.principal),
      ),
    });

  query = (id: string) =>
    id === fixture.revenueQuery.query.id
      ? answer(fixture.revenueQuery)
      : fail(
          "not_found",
          `There is no query ${id}, or it isn't yours.`,
          "Open it from the query list.",
        );

  runSql = ({ maxRows }: { sql: string; maxRows: number }) => {
    if (maxRows < 1 || maxRows > MAX_SQL_ROWS) {
      return fail(
        "bad_request",
        `maxRows is ${maxRows}, outside 1 to ${MAX_SQL_ROWS}.`,
        "Ask for at most 10,000 rows.",
      );
    }
    const rows = fixture.sqlResult.rows.slice(0, maxRows);
    return answer({
      ...fixture.sqlResult,
      rows,
      truncated: rows.length < fixture.sqlResult.rows.length,
    });
  };

  cancelSql = (queryId: string) => answer({ ...fixture.sqlCancel, queryId });
  notebooks = () =>
    answer({
      notebooks: fixture.notebooks.notebooks.map((summary) => {
        const saved = this.#notebooks.get(summary.id);
        return saved === undefined
          ? summary
          : { id: saved.id, title: saved.title, updatedAt: saved.updatedAt };
      }),
    });

  notebook = (id: string) => {
    const notebook = this.#notebooks.get(id);
    return notebook === undefined
      ? fail("not_found", `There is no notebook ${id}.`, "Open it from the notebook list.")
      : answer(notebook);
  };

  saveNotebook = (id: string, save: NotebookSave) => {
    const notebook: Notebook = { id, ...save, updatedAt: fixture.weeklyRevenue.updatedAt };
    this.#notebooks.set(id, notebook);
    return answer(notebook);
  };

  deleteNotebook = (id: string) => {
    this.#notebooks.delete(id);
    return Promise.resolve();
  };

  access = () => answer(fixture.access);
  testAccess = ({ principal }: { principal: string; sql: string }) =>
    answer({ ...fixture.accessTest, principal });
  connect = () => answer(fixture.connect);
}
