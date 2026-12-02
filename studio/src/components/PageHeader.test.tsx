import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageHeader } from "./PageHeader";

describe("PageHeader", () => {
  it("shows breadcrumbs, title, lead and actions", () => {
    render(
      <PageHeader
        title="orders"
        breadcrumbs={["Catalog", "glue", "sales"]}
        lead="s3://acme-lake/sales/orders"
        actions={<button type="button">Query</button>}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "orders" })).toBeInTheDocument();
    const trail = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(
      within(trail)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Catalog", "glue", "sales"]);
    expect(screen.getByText("s3://acme-lake/sales/orders")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Query" })).toBeInTheDocument();
  });

  it("leaves out the breadcrumb trail when there is none", () => {
    render(<PageHeader title="Overview" />);
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
});
