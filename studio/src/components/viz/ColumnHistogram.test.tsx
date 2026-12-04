import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { salesOrders, salesOrdersColumns } from "../../fixtures/fixtures.gen";
import { ColumnHistogram, histogramSummary } from "./ColumnHistogram";

const column = (name: string) => {
  const profile = salesOrdersColumns.columns.find((candidate) => candidate.name === name);
  if (profile === undefined) throw new Error(`no column ${name}`);
  return profile;
};
const pct = (share: number) =>
  new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 }).format(share);

describe("ColumnHistogram", () => {
  it("sums up text columns by their commonest values and their nulls", () => {
    expect(histogramSummary(column("region"), salesOrders.rows)).toBe(
      `region: Bengaluru most common (${pct(0.271)}), then Mumbai (${pct(0.238)}). No nulls.`,
    );
  });

  it("sums up numbers by their range and busiest bucket", () => {
    const summary = histogramSummary(column("amount"), salesOrders.rows);
    const decimal = (value: number) =>
      new Intl.NumberFormat(undefined, { minimumFractionDigits: 2 }).format(value);
    expect(summary).toContain(
      `sampled values from 0.00 to ${decimal(184999)}, most between 0.00 and 500.00`,
    );
  });

  it("draws a 24px bar strip for result-table headers, labelled with the summary", () => {
    const { container } = render(
      <ColumnHistogram profile={column("amount")} rows={salesOrders.rows} size="inline" />,
    );
    const svg = screen.getByRole("img", {
      name: histogramSummary(column("amount"), salesOrders.rows),
    });
    expect(svg).toHaveAttribute("height", "24");
    expect(container.querySelectorAll("rect")).toHaveLength(4);
  });

  it("lists top values with their shares, and counts the nulls", () => {
    render(<ColumnHistogram profile={column("customer_id")} rows={salesOrders.rows} />);
    expect(screen.getByText("null")).toBeInTheDocument();
    expect(screen.getByText(/^(11,042,331|1,10,42,331) nulls \(/)).toBeInTheDocument();
  });

  it("says when a column has no nulls", () => {
    render(<ColumnHistogram profile={column("region")} rows={salesOrders.rows} />);
    expect(screen.getByText("No nulls")).toBeInTheDocument();
  });

  it("shows the same numbers as a table", () => {
    render(<ColumnHistogram profile={column("amount")} rows={salesOrders.rows} />);
    fireEvent.click(screen.getByRole("button", { name: "Show as table" }));
    const table = screen.getByRole("table", { name: "amount distribution" });
    expect(within(table).getByText("0.00 to 500.00")).toBeInTheDocument();
    expect(within(table).getByText("38120")).toBeInTheDocument();
  });
});
