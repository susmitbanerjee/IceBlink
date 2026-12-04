import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { revenueQuery, salesOrdersFiles } from "../../fixtures/fixtures.gen";
import { ReceiptPanel } from "./ReceiptPanel";
import { receiptText } from "./receiptText";

const SUMMARY = "Read 57 of 1,204 files from snapshot 8841 in 1.03 s.";

function renderReceipt(size: "compact" | "full" = "compact", files = salesOrdersFiles) {
  return render(
    <ReceiptPanel
      queryId={revenueQuery.query.id}
      receipt={revenueQuery.receipt}
      size={size}
      files={files}
    />,
  );
}

describe("ReceiptPanel", () => {
  it("sums up what the query read and how long it took", () => {
    renderReceipt();
    expect(
      screen.getByRole("figure", {
        name: SUMMARY.replace(
          "1.03",
          new Intl.NumberFormat(undefined, { minimumFractionDigits: 2 }).format(1.03),
        ),
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "57 of 1,204 files read (4.7%)" })).toBeInTheDocument();
    expect(screen.getByText("8841").parentElement).toHaveTextContent("8841 · 13:58:44 · spark-etl");
    expect(screen.getByText("942.2 MB from storage · 0 B from cache")).toBeInTheDocument();
  });

  it("shows files read as a bar when it has no file map to draw", () => {
    render(<ReceiptPanel queryId={revenueQuery.query.id} receipt={revenueQuery.receipt} />);
    expect(screen.getByRole("progressbar", { name: "57 of 1,204 files read" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /files read \(/ })).not.toBeInTheDocument();
  });

  it("splits the time into its four phases, in words as well as the bar", () => {
    renderReceipt();
    expect(
      screen.getByRole("img", {
        name: "Planning 18 ms, Metadata 9 ms, Scan 952 ms, Execution 52 ms",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("952 ms")).toBeInTheDocument();
  });

  it("copies the query ID, and the whole receipt in the CLI's layout", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    renderReceipt();
    fireEvent.click(screen.getByRole("button", { name: "Copy query ID" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Copied the query ID"),
    );
    expect(writeText).toHaveBeenCalledWith("q-20261118-141012-0057");
    fireEvent.click(screen.getByRole("button", { name: "Copy as text" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Copied the receipt as text"),
    );
    expect(writeText).toHaveBeenLastCalledWith(
      receiptText(revenueQuery.query.id, revenueQuery.receipt),
    );
  });

  it("says so when the clipboard refuses", async () => {
    vi.stubGlobal("navigator", {
      clipboard: { writeText: vi.fn(async () => Promise.reject(new Error("denied"))) },
    });
    renderReceipt();
    fireEvent.click(screen.getByRole("button", { name: "Copy as text" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Couldn't reach the clipboard"),
    );
  });

  it("shows the same numbers as a table, and the policy in the full size", () => {
    renderReceipt("full");
    expect(screen.getByText("Policy")).toBeInTheDocument();
    // The embedded file map is bare: the receipt's toggle is the only one.
    fireEvent.click(screen.getByRole("button", { name: "Show as table" }));
    const table = screen.getByRole("table", { name: "Receipt" });
    for (const value of [
      "57 of 1204",
      "987918755",
      "952.4",
      "1031.4",
      "8841, committed 2026-11-18T13:58:44+05:30",
    ]) {
      expect(within(table).getByText(value)).toBeInTheDocument();
    }
  });

  it("says a query read no files when it ended before any scan", () => {
    render(
      <ReceiptPanel
        queryId="q-refused"
        receipt={{ ...revenueQuery.receipt, tables: [], elapsedMs: 4.2 }}
        size="full"
      />,
    );
    expect(
      screen.getByRole("figure", { name: "Read no files: it ended after 4 ms, before any scan." }),
    ).toBeInTheDocument();
  });
});
