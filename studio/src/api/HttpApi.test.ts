import { describe, expect, it, vi } from "vitest";
import { ApiError } from "./ApiError";
import { fakeStudioServer } from "./fakeStudioServer";
import { HttpApi } from "./HttpApi";
import { safeReturnPath } from "./signIn";

function api(fetch: typeof globalThis.fetch, onSignedOut = vi.fn()) {
  const http = new HttpApi({
    fetch,
    origin: "http://127.0.0.1:8123",
    currentPath: () => "/studio/sql?notebook=weekly-revenue",
    onSignedOut,
  });
  return { http, onSignedOut };
}

const answering = (status: number, body: unknown) =>
  vi.fn(async () => Response.json(body, { status }));

describe("HttpApi", () => {
  it("builds every URL under /studio/api/v1 on its own origin, each segment encoded", () => {
    const { http } = api(answering(200, {}));
    const url = http.url(["tables", "sales", "order lines/2026"], { window: "1h", cursor: null });
    expect(url.href).toBe(
      "http://127.0.0.1:8123/studio/api/v1/tables/sales/order%20lines%2F2026?window=1h",
    );
  });

  it("marks every request that isn't a read, and only those, as coming from Studio", async () => {
    const server = fakeStudioServer();
    const { http } = api(server.fetch);
    await http.catalog();
    await http.runSql({ sql: "SELECT 1", maxRows: 10 });
    await http.deleteNotebook("weekly-revenue");
    const [read, sql, removal] = server.requests;
    expect(read?.headers.get("X-Iceblink-Request")).toBeNull();
    expect(sql?.headers.get("X-Iceblink-Request")).toBe("1");
    expect(sql?.headers.get("Content-Type")).toBe("application/json");
    expect(removal?.headers.get("X-Iceblink-Request")).toBe("1");
    expect(server.requests.every((request) => request.credentials === "same-origin")).toBe(true);
  });

  it("turns an error body into an ApiError carrying the fix and request ID", async () => {
    const body = {
      error: {
        code: "not_found",
        message: "There is no table sales.nope.",
        fix: "Check the name in the catalog tree.",
        requestId: "3f9a",
      },
    };
    const { http, onSignedOut } = api(answering(404, body));
    const error = await http
      .table({ namespace: "sales", table: "nope" })
      .catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 404,
      code: "not_found",
      message: "There is no table sales.nope.",
      fix: "Check the name in the catalog tree.",
      requestId: "3f9a",
    });
    expect(onSignedOut).not.toHaveBeenCalled();
  });

  it("sends a signed-out person to sign-in, remembering where they were", async () => {
    const body = {
      error: {
        code: "not_signed_in",
        message: "Your session ended.",
        fix: "Sign in again.",
        requestId: "1",
      },
    };
    const { http, onSignedOut } = api(answering(401, body));
    await expect(http.catalog()).rejects.toMatchObject({ status: 401, code: "not_signed_in" });
    expect(onSignedOut).toHaveBeenCalledWith(
      "/studio/sign-in?next=%2Fstudio%2Fsql%3Fnotebook%3Dweekly-revenue",
    );
    const next = new URL(onSignedOut.mock.calls[0]?.[0] ?? "", "http://x").searchParams.get("next");
    expect(safeReturnPath(next)).toBe("/studio/sql?notebook=weekly-revenue");
  });

  it("doesn't redirect a failed sign-in: the sign-in page shows the message", async () => {
    const body = {
      error: {
        code: "wrong_credentials",
        message: "Wrong user name or password",
        fix: "Use the same user name and password as for psql.",
        requestId: "2",
      },
    };
    const { http, onSignedOut } = api(answering(401, body));
    await expect(http.signIn({ user: "analyst", password: "x" })).rejects.toMatchObject({
      code: "wrong_credentials",
      message: "Wrong user name or password",
    });
    expect(onSignedOut).not.toHaveBeenCalled();
  });

  it("explains an answer without an error body, such as a proxy's HTML page", async () => {
    const { http } = api(vi.fn(async () => new Response("<h1>Bad gateway</h1>", { status: 502 })));
    await expect(http.version()).rejects.toMatchObject({
      status: 502,
      code: "internal",
      fix: expect.stringMatching(/iceblink is running/),
    });
  });

  it("resolves an answer without a body to nothing", async () => {
    const { http } = api(vi.fn(async () => new Response(null, { status: 204 })));
    await expect(http.signOut()).resolves.toBeUndefined();
  });
});
