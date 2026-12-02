import { describe, expect, it } from "vitest";
import { safeReturnPath, signInPath } from "./signIn";

describe("signInPath", () => {
  it("remembers where the person was", () => {
    expect(signInPath("/studio/catalog?table=sales.orders")).toBe(
      "/studio/sign-in?next=%2Fstudio%2Fcatalog%3Ftable%3Dsales.orders",
    );
  });
});

describe("safeReturnPath", () => {
  it.each([
    ["/studio/sql?notebook=weekly-revenue", "/studio/sql?notebook=weekly-revenue"],
    ["/studio/queries#q-1", "/studio/queries#q-1"],
    [null, "/studio/"],
    ["", "/studio/"],
    ["https://evil.example/studio/", "/studio/"],
    ["//evil.example/studio/", "/studio/"],
    ["/studio//evil.example", "/studio/"],
    ["/studio/sign-in?next=/studio/sql", "/studio/"],
    ["/elsewhere", "/studio/"],
    ["/studio/../admin", "/studio/"],
  ])("sends %j to %j", (next, path) => {
    expect(safeReturnPath(next)).toBe(path);
  });
});
