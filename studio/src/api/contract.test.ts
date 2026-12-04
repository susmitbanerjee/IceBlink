import { describe, expect, it } from "vitest";
import { ApiError } from "./ApiError";
import { FixtureApi } from "./FixtureApi";
import { fakeStudioServer } from "./fakeStudioServer";
import { HttpApi } from "./HttpApi";
import type { StudioApi } from "./StudioApi";

const ORDERS = { namespace: "sales", table: "orders" };

const implementations: readonly (readonly [string, () => StudioApi])[] = [
  ["FixtureApi", () => new FixtureApi()],
  [
    "HttpApi",
    () =>
      new HttpApi({
        fetch: fakeStudioServer().fetch,
        origin: "http://127.0.0.1:8123",
        currentPath: () => "/studio/",
        onSignedOut: () => {},
      }),
  ],
];

async function rejection(promise: Promise<unknown>): Promise<ApiError> {
  const error: unknown = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  if (!(error instanceof ApiError)) {
    throw new Error(`expected an ApiError, got ${String(error)}`);
  }
  return error;
}

describe.each(implementations)("%s keeps the Studio API contract", (_, make) => {
  it("reports the version and the session, and signs out", async () => {
    const api = make();
    expect((await api.version()).version).toBe("0.1.0");
    expect(await api.signIn({ user: "analyst", password: "hunter2" })).toEqual({
      user: "analyst",
      expiresInSeconds: 43_200,
      idleTimeoutSeconds: 1800,
    });
    expect((await api.session()).user).toBe("analyst");
    await api.signOut();
    const error = await rejection(api.session());
    expect([error.status, error.code]).toEqual([401, "not_signed_in"]);
  });

  it("tells the design's story in the overview, for both windows", async () => {
    const api = make();
    const day = await api.overview("24h");
    expect(day.instance.name).toBe("acme-prod");
    expect(day.metrics.queries).toBe("5995");
    expect(day.metrics.bytesCopied).toBe("0");
    expect(day.activityByClient).toHaveLength(24);
    expect(day.freshTables[0]).toEqual({
      namespace: "sales",
      table: "orders",
      snapshotId: "8841",
      committedAt: "2026-11-18T13:58:44+05:30",
      lagSeconds: 7,
    });
    expect([day.metrics.queriesPerMinute, day.recentQueries.length]).toEqual([4.2, 10]);
    expect((await api.overview("1h")).window).toBe("1h");
  });

  it("lists 42 tables in six namespaces", async () => {
    const catalog = await make().catalog();
    expect(catalog.namespaces.map((namespace) => namespace.name)).toEqual([
      "crm",
      "events",
      "finance",
      "inventory",
      "sales",
      "support",
    ]);
    expect(catalog.namespaces.flatMap((namespace) => namespace.tables)).toHaveLength(42);
  });

  it("describes sales.orders at snapshot 8841, with 8842 adding 214,380 rows", async () => {
    const api = make();
    const summary = await api.table(ORDERS);
    expect([summary.snapshot.id, summary.files, summary.smallFiles]).toEqual(["8841", 1204, 312]);
    const { snapshots } = await api.snapshots(ORDERS);
    expect(snapshots[0]).toMatchObject({ id: "8842", operation: "append", addedRows: "214380" });
    const files = await api.files(ORDERS);
    expect([
      files.totalFiles,
      files.sampled,
      files.sizeBytes.length,
      files.rows.length,
      files.partition.length,
    ]).toEqual([1204, false, 1204, 1204, 1204]);
    expect(files.partition.every((index) => index < files.partitions.length)).toBe(true);
    const columns = await api.columns(ORDERS);
    expect(
      columns.columns.find((column) => column.name === "region")?.topValues.map((top) => top.value),
    ).toEqual(["Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad", "Pune"]);
    const preview = await api.preview(ORDERS);
    expect(preview.rows.length).toBeLessThanOrEqual(100);
    expect(preview.rows[0]?.[0]).toBe("90412877311");
  });

  it("refuses an unknown table with a 404 that says what to do", async () => {
    const error = await rejection(make().table({ namespace: "sales", table: "nope" }));
    expect([error.status, error.code]).toEqual([404, "not_found"]);
    expect(error.fix).toMatch(/catalog tree|grant/);
  });

  it("finds queries by filter and gives a receipt naming the 57 of 1,204 files read", async () => {
    const api = make();
    const { queries, nextCursor } = await api.queries({ range: "1h", status: "ok" });
    expect(queries.length).toBeGreaterThan(0);
    expect(queries.every((query) => query.status === "ok")).toBe(true);
    expect(nextCursor).toBeNull();
    const first = queries[0];
    expect(first?.tables).toEqual([{ namespace: "sales", table: "orders" }]);
    const detail = await api.query(first?.id ?? "");
    expect(detail.applicationName).toBe("Metabase");
    const [read] = detail.receipt.tables;
    expect([read?.snapshotId, read?.filesRead, read?.filesTotal, read?.fileIndexes.length]).toEqual(
      ["8841", 57, 1204, 57],
    );
    expect((await rejection(api.query("no-such-query"))).code).toBe("not_found");
  });

  it("pages queries newest first, 50 at a time, without overlap", async () => {
    const api = make();
    const first = await api.queries({ range: "24h" });
    const second = await api.queries({ range: "24h", cursor: first.nextCursor ?? "" });
    expect([first.queries.length, second.queries.length]).toEqual([50, 50]);
    const ids = [...first.queries, ...second.queries].map((query) => query.id);
    expect(new Set(ids).size).toBe(100);
    const times = [...first.queries, ...second.queries].map((query) => Date.parse(query.startedAt));
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(first.principals).toContain("growth-agent");
    expect(first.tables).toContain("sales.orders");
  });

  it("filters queries by table, minimum time and text, and says why one failed", async () => {
    const api = make();
    const slow = await api.queries({ range: "24h", table: "events.clicks", minMs: 60_000 });
    expect(slow.queries.map((query) => query.status)).toEqual(["timeout", "timeout"]);
    const found = await api.queries({ range: "1h", search: "T.MINUTES" });
    expect(found.queries.every((query) => query.status === "failed")).toBe(true);
    const failed = await api.query(found.queries[0]?.id ?? "");
    expect(failed.error).toEqual({ sqlstate: "42703", message: "column t.minutes does not exist" });
  });

  it("runs SQL within the row limit, and cancels", async () => {
    const api = make();
    const result = await api.runSql({ sql: "SELECT region FROM sales.orders", maxRows: 10_000 });
    expect(result.rows.map((row) => row[0])).toEqual([
      "Bengaluru",
      "Mumbai",
      "Delhi NCR",
      "Hyderabad",
      "Pune",
    ]);
    expect([result.truncated, result.receipt.tables[0]?.filesRead]).toEqual([false, 57]);
    const cut = await api.runSql({ sql: "SELECT region FROM sales.orders", maxRows: 2 });
    expect([cut.rows.length, cut.truncated]).toEqual([2, true]);
    expect((await rejection(api.runSql({ sql: "SELECT 1", maxRows: 10_001 }))).code).toBe(
      "bad_request",
    );
    expect(await api.cancelSql(result.queryId)).toEqual({
      queryId: result.queryId,
      cancelled: true,
    });
  });

  it("keeps the caller's own notebooks", async () => {
    const api = make();
    expect((await api.notebooks()).notebooks.map((notebook) => notebook.title)).toContain(
      "Weekly revenue",
    );
    const saved = await api.saveNotebook("weekly-revenue", {
      title: "Weekly revenue by region",
      cells: [{ id: "c1", sql: "SELECT 1" }],
    });
    expect((await api.notebook("weekly-revenue")).title).toBe(saved.title);
    await api.deleteNotebook("weekly-revenue");
    expect((await rejection(api.notebook("weekly-revenue"))).code).toBe("not_found");
  });

  it("shows the policy matrix, tests access, and lists connections", async () => {
    const api = make();
    const matrix = await api.access();
    expect(
      matrix.grants.find((grant) => grant.principal === "customer-dashboards")?.rowFilter,
    ).toBe("tenant_id = caller's tenant");
    const verdict = await api.testAccess({
      principal: "#sales-ops",
      sql: "SELECT * FROM finance.ledger",
    });
    expect([verdict.principal, verdict.allowed]).toEqual(["#sales-ops", false]);
    expect((await api.connect()).clients.map((client) => client.client)).toEqual([
      "psql",
      "bi",
      "agents",
      "slack",
    ]);
  });
});
