import { describe, expect, it } from "vitest";
import { revenueQuery } from "../../fixtures/fixtures.gen";
import { receiptMeasures, receiptText } from "./receiptText";

describe("receiptText", () => {
  it("prints the receipt in the CLI's aligned layout, the same in every locale", () => {
    expect(receiptText(revenueQuery.query.id, revenueQuery.receipt)).toBe(
      [
        "query     q-20261118-141012-0057",
        "snapshot  sales.orders @ 8841, committed 2026-11-18T13:58:44+05:30 by spark-etl",
        "files     57 of 1,204 read (4.7%)",
        "bytes     942.2 MB from storage, 0 B from cache",
        "rows      5",
        "time      1.03 s: planning 18 ms, metadata 9 ms, scan 952 ms, execution 52 ms",
        "policy    none",
        "",
      ].join("\n"),
    );
  });

  it("lists every policy that shaped the answer", () => {
    const receipt = {
      ...revenueQuery.receipt,
      policies: ["row filter tenant_id = 'm-0412'", "customer_id masked"],
    };
    expect(receiptText("q-1", receipt)).toContain(
      "policy    row filter tenant_id = 'm-0412'; customer_id masked\n",
    );
  });

  it("lists the receipt's measures exactly as the API sent them, for its table", () => {
    const measures = receiptMeasures(revenueQuery.query.id, revenueQuery.receipt);
    expect(measures.slice(0, 4)).toEqual([
      { measure: "Query ID", value: "q-20261118-141012-0057" },
      { measure: "Snapshot of sales.orders", value: "8841, committed 2026-11-18T13:58:44+05:30" },
      { measure: "Files read of sales.orders", value: "57 of 1204" },
      { measure: "Bytes from storage", value: "987918755" },
    ]);
    expect(measures.at(-1)).toEqual({ measure: "Total (ms)", value: "1031.4" });
  });
});
