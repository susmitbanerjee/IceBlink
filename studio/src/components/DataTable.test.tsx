import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { tokens } from "../tokens/tokens";
import { countText, type DataColumn, DataTable, ROW_HEIGHT } from "./DataTable";
import type { DataRow } from "./dataTableSort";

const columns: readonly DataColumn[] = [
  { key: "id", label: "order_id", mono: true },
  { key: "region", label: "region" },
  { key: "amount", label: "amount", numeric: true },
];

function orders(count: number): DataRow[] {
  return Array.from({ length: count }, (_, index) => ({
    id: String(90412870000 + index),
    region: index % 2 === 0 ? "Bengaluru" : "Mumbai",
    amount: index === 3 ? null : `${(index * 37) % 5000}.50`,
  }));
}

const format = new Intl.NumberFormat();

function renderTable(rows: readonly DataRow[], totalRows?: string) {
  return render(
    <DataTable
      label="Newest orders"
      columns={columns}
      rows={rows}
      rowKey={(row) => row.id ?? ""}
      height={460}
      selectedKey="90412870001"
      {...(totalRows === undefined ? {} : { totalRows })}
    />,
  );
}

const bodyRows = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .filter((row) => row.closest("tbody"));

describe("DataTable", () => {
  it("renders only the rows in view for 10,000 rows, and says how many there are", () => {
    renderTable(orders(10_000));
    expect(bodyRows().length).toBeLessThan(40);
    expect(screen.getByRole("table")).toHaveAttribute("aria-rowcount", "10001");
    expect(screen.getByRole("status")).toHaveTextContent(`${format.format(10_000)} rows`);
  });

  it("moves the window of rows as the table scrolls", () => {
    const { container } = renderTable(orders(10_000));
    const scroller = container.querySelector("table")?.parentElement;
    if (!scroller) throw new Error("no scroller");
    scroller.scrollTop = 5000 * ROW_HEIGHT;
    fireEvent.scroll(scroller);
    const indexes = bodyRows().map((row) => Number(row.getAttribute("aria-rowindex")));
    expect(Math.min(...indexes)).toBeGreaterThan(4900);
    expect(bodyRows().length).toBeLessThan(40);
    expect(screen.getByText("90412875000")).toBeInTheDocument();
  });

  it("shows when only part of the rows arrived", () => {
    renderTable(orders(1000), "4120844");
    expect(screen.getByRole("status")).toHaveTextContent(
      `Showing ${format.format(1000)} of ${format.format(4_120_844)} rows`,
    );
  });

  it("sorts by a column's header button, numbers exactly and nulls last", () => {
    renderTable(orders(8));
    const amount = screen.getByRole("columnheader", { name: /amount/ });
    expect(amount).toHaveAttribute("aria-sort", "none");
    fireEvent.click(within(amount).getByRole("button"));
    expect(amount).toHaveAttribute("aria-sort", "ascending");
    const firstAmounts = bodyRows().map((row) => row.lastElementChild?.textContent);
    expect(firstAmounts).toEqual([
      "0.50",
      "37.50",
      "74.50",
      "148.50",
      "185.50",
      "222.50",
      "259.50",
      "null",
    ]);
    fireEvent.click(within(amount).getByRole("button"));
    expect(amount).toHaveAttribute("aria-sort", "descending");
    expect(bodyRows()[0]?.lastElementChild).toHaveTextContent("259.50");
  });

  it("says so when there are no rows", () => {
    renderTable([]);
    expect(screen.getByRole("status")).toHaveTextContent("0 rows");
    expect(screen.getByRole("cell", { name: "No rows." })).toBeInTheDocument();
  });

  it("marks the selected row in words as well as colour", () => {
    renderTable(orders(3));
    expect(screen.getByText("Selected:").closest("td")).toHaveTextContent("Selected: 90412870001");
  });

  it("keeps its row height in step with the --size-row token", () => {
    expect(tokens["--size-row"]).toBe(`${ROW_HEIGHT}px`);
  });
});

describe("countText", () => {
  it.each([
    [1, undefined, "1 row"],
    [0, undefined, "0 rows"],
    [3, "3", "3 rows"],
    [
      2,
      "18446744073709551615",
      `Showing 2 of ${format.format("18446744073709551615" as `${number}`)} rows`,
    ],
  ])("%s of %s", (shown, total, text) => {
    expect(countText(shown, total)).toBe(text);
  });

  it("draws a column from its render function and still sorts by the value", () => {
    render(
      <DataTable
        label="Regions"
        columns={[
          {
            key: "region",
            label: "region",
            render: (row) => <a href={`#${row.region}`}>{`Go to ${row.region}`}</a>,
          },
        ]}
        rows={[{ region: "Mumbai" }, { region: "Bengaluru" }]}
        rowKey={(row) => row.region ?? ""}
        height={200}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "region" }));
    const links = screen.getAllByRole("link").map((link) => link.textContent);
    expect(links).toEqual(["Go to Bengaluru", "Go to Mumbai"]);
    expect(screen.getByRole("link", { name: "Go to Mumbai" }).closest("td")).not.toHaveAttribute(
      "title",
    );
  });
});
