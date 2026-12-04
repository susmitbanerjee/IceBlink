import { describe, expect, it } from "vitest";
import type { QuerySummary } from "../../api/types.gen";
import {
  formatLatency,
  formatRate,
  formatSpan,
  freshness,
  querySentence,
  updatedText,
} from "./overviewFormat";

const query: QuerySummary = {
  id: "q-1",
  principal: "bi-reader",
  client: "bi",
  fingerprint: "SELECT 1",
  tables: [{ namespace: "sales", table: "orders" }],
  status: "ok",
  startedAt: "2026-11-18T14:09:12+05:30",
  elapsedMs: 1031.4,
  rows: "5",
  filesRead: 57,
  bytesRead: "987918755",
};

describe("overviewFormat", () => {
  it.each([
    [0, "0 s"],
    [7.9, "7 s"],
    [59, "59 s"],
    [60, "1 min"],
    [420, "7 min"],
    [3599, "59 min"],
    [3600, "1 h"],
    [86_399, "23 h"],
    [86_400, "1 day"],
    [3 * 86_400, "3 days"],
  ])("says %s seconds as %s", (seconds, text) => {
    expect(formatSpan(seconds)).toBe(text);
  });

  it.each([
    [0, "updated just now"],
    [999, "updated just now"],
    [4200, "updated 4 s ago"],
    [125_000, "updated 2 min ago"],
  ])("says data %s ms old was %s", (age, text) => {
    expect(updatedText(age)).toBe(text);
  });

  it.each([
    [412.8, "413 ms"],
    [1100, "1.1 s"],
    [1900, "1.9 s"],
    [120_000, "120.0 s"],
  ])("shows a %s ms latency as %s", (milliseconds, text) => {
    expect(formatLatency(milliseconds)).toBe(text);
  });

  it("shows queries a minute to one decimal", () => {
    expect([formatRate(6), formatRate(6.86)]).toEqual(["6.0", "6.9"]);
  });

  it.each([
    [0, "Current", "ok"],
    [29.9, "Current", "ok"],
    [30, "Behind", "warn"],
    [299, "Behind", "warn"],
    [300, "Stale", "err"],
    [86_400, "Stale", "err"],
  ])("calls a lag of %s s %s (%s)", (lag, word, tone) => {
    expect(freshness(lag)).toEqual([word, tone]);
  });

  it.each<[Partial<QuerySummary>, string]>([
    [{}, "bi-reader read 57 files of sales.orders in 1.03 s"],
    [{ status: "running", elapsedMs: 640 }, "bi-reader is reading sales.orders, 640 ms so far"],
    [{ status: "refused", tables: [] }, "bi-reader asked for no table · refused by policy"],
    [{ status: "timeout", elapsedMs: 120_000 }, "bi-reader · sales.orders · stopped at 120 s"],
    [{ status: "failed", elapsedMs: 22 }, "bi-reader · sales.orders · failed after 22 ms"],
    [{ status: "cancelled" }, "bi-reader · sales.orders · cancelled after 1.03 s"],
    [{ filesRead: 1 }, "bi-reader read 1 file of sales.orders in 1.03 s"],
    [
      { tables: [...query.tables, { namespace: "support", table: "tickets" }] },
      "bi-reader read 57 files of sales.orders and 1 more in 1.03 s",
    ],
  ])("tells %o as a sentence", (change, sentence) => {
    expect(querySentence({ ...query, ...change })).toBe(sentence);
  });
});
