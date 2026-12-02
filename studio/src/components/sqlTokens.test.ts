import { describe, expect, it } from "vitest";
import { type SqlTokenKind, tokenizeSql } from "./sqlTokens";

function kinds(sql: string): [SqlTokenKind, string][] {
  return tokenizeSql(sql)
    .flat()
    .filter((token) => token.kind !== "plain")
    .map((token) => [token.kind, token.text]);
}

describe("tokenizeSql", () => {
  it.each<[string, [SqlTokenKind, string][]]>([
    [
      "SELECT region FROM sales.orders",
      [
        ["keyword", "SELECT"],
        ["keyword", "FROM"],
      ],
    ],
    ["count(*)", [["function", "count"]]],
    ["sum (amount)", [["function", "sum"]]],
    ["'7 days'", [["string", "'7 days'"]]],
    ["'it''s'", [["string", "'it''s'"]]],
    [
      "LIMIT 10",
      [
        ["keyword", "LIMIT"],
        ["number", "10"],
      ],
    ],
    [
      "1.5e3 .25",
      [
        ["number", "1.5e3"],
        ["number", ".25"],
      ],
    ],
    ["-- top regions", [["comment", "-- top regions"]]],
    ['"Order Id"', []],
    ["order_id2", []],
    ["'unterminated", [["string", "'unterminated"]]],
  ])("colours %j", (sql, expected) => {
    expect(kinds(sql)).toEqual(expected);
  });

  it("keeps every character, line by line, including multi-line comments", () => {
    const sql = "SELECT 1 /* first\nsecond */\nFROM t";
    const lines = tokenizeSql(sql);
    expect(lines.map((line) => line.map((token) => token.text).join(""))).toEqual(sql.split("\n"));
    expect(lines[1]?.[0]).toEqual({ kind: "comment", text: "second */" });
  });

  it("gives an empty line for empty input", () => {
    expect(tokenizeSql("")).toEqual([[]]);
  });
});
