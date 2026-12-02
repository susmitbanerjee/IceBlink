import { describe, expect, it } from "vitest";
import { compareDecimalStrings, sortRows } from "./dataTableSort";

describe("compareDecimalStrings", () => {
  it.each([
    ["2", "10", -1],
    ["10", "2", 1],
    ["9007199254740993", "9007199254740992", 1],
    ["18446744073709551615", "18446744073709551614", 1],
    ["-5", "3", -1],
    ["-5", "-30", 1],
    ["1.50", "1.5", 0],
    ["0.1", "0.09", 1],
    ["007", "7", 0],
    ["-0", "0", 0],
    ["1249.00", "389.50", 1],
    ["abc", "abd", -1],
  ])("%s against %s", (a, b, sign) => {
    expect(Math.sign(compareDecimalStrings(a, b))).toBe(sign);
  });
});

describe("sortRows", () => {
  const rows = [
    { id: "1", amount: "1,249.00".replaceAll(",", ""), region: "Mumbai" },
    { id: "2", amount: "389.50", region: "bengaluru" },
    { id: "3", amount: null, region: "Delhi NCR" },
    { id: "4", amount: "2199.00", region: null },
  ];

  it("leaves the order alone until asked", () => {
    expect(sortRows(rows, undefined, false)).toBe(rows);
  });

  it("sorts numbers exactly and keeps nulls last in both directions", () => {
    const ids = (direction: "ascending" | "descending") =>
      sortRows(rows, { key: "amount", direction }, true).map((row) => row.id);
    expect(ids("ascending")).toEqual(["2", "1", "4", "3"]);
    expect(ids("descending")).toEqual(["4", "1", "2", "3"]);
  });

  it("sorts text without regard to case", () => {
    const ids = sortRows(rows, { key: "region", direction: "ascending" }, false).map(
      (row) => row.id,
    );
    expect(ids).toEqual(["2", "3", "1", "4"]);
  });
});
