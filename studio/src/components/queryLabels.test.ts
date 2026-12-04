import { describe, expect, it } from "vitest";
import { tablesText } from "./queryLabels";

const orders = { namespace: "sales", table: "orders" };
const tickets = { namespace: "support", table: "tickets" };

describe("tablesText", () => {
  it.each([
    [[], "no table"],
    [[orders], "sales.orders"],
    [[orders, tickets], "sales.orders and 1 more"],
    [[orders, tickets, tickets], "sales.orders and 2 more"],
  ])("names %o as %s", (tables, text) => {
    expect(tablesText({ tables })).toBe(text);
  });
});
