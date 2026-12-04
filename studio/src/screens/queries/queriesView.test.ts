import { describe, expect, it } from "vitest";
import { isFiltered, parseView, type QueriesView, viewFilters, viewSearch } from "./queriesView";

const EMPTY: QueriesView = {
  range: "1h",
  client: null,
  status: null,
  principal: null,
  table: null,
  minMs: null,
  search: "",
  selected: null,
};

describe("queriesView", () => {
  it.each<[string, Partial<QueriesView>]>([
    ["", {}],
    ["range=24h", { range: "24h" }],
    ["range=1y", {}],
    ["client=bi&status=timeout", { client: "bi", status: "timeout" }],
    ["client=excel&status=slow", {}],
    ["principal=%23sales-ops", { principal: "#sales-ops" }],
    ["principal=", {}],
    ["table=sales.orders", { table: "sales.orders" }],
    ["min=1000", { minMs: 1000 }],
    ["min=-5", {}],
    ["min=1.5", {}],
    ["min=soon", {}],
    ["q=region+sum", { search: "region sum" }],
    ["query=q-1", { selected: "q-1" }],
  ])("reads ?%s", (search, view) => {
    expect(parseView(new URLSearchParams(search))).toEqual({ ...EMPTY, ...view });
  });

  it.each<[Partial<QueriesView>, string]>([
    [{}, ""],
    [{ range: "7d" }, "range=7d"],
    [{ principal: "#sales-ops", minMs: 60_000 }, "principal=%23sales-ops&min=60000"],
    [{ search: "t.minutes", selected: "q-1" }, "q=t.minutes&query=q-1"],
  ])("writes %o as ?%s", (view, search) => {
    expect(viewSearch({ ...EMPTY, ...view })).toBe(search);
  });

  it("round-trips every field through the URL", () => {
    const view: QueriesView = {
      range: "15m",
      client: "agents",
      status: "failed",
      principal: "analyst",
      table: "support.tickets",
      minMs: 100,
      search: "count(*) & more",
      selected: "q-20261118-140530-0005",
    };
    expect(parseView(new URLSearchParams(viewSearch(view)))).toEqual(view);
  });

  it("asks the API for the view's filters, without the selection", () => {
    expect(viewFilters({ ...EMPTY, client: "psql", search: "" })).toEqual({
      range: "1h",
      client: "psql",
      status: null,
      principal: null,
      table: null,
      minMs: null,
      search: null,
    });
  });

  it("counts only filters beyond the range and the selection", () => {
    expect(isFiltered({ ...EMPTY, range: "7d", selected: "q-1" })).toBe(false);
    expect(isFiltered({ ...EMPTY, search: "x" })).toBe(true);
  });
});
