import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card } from "./Card";

describe("Card", () => {
  it("is a region named by its title, with subtitle, actions and body", () => {
    render(
      <Card
        title="Busiest tables"
        subtitle="Lag behind the latest commit"
        actions={<button type="button">View all</button>}
      >
        <p>sales.orders</p>
      </Card>,
    );
    const card = screen.getByRole("region", { name: "Busiest tables" });
    expect(card).toHaveTextContent("Lag behind the latest commit");
    expect(screen.getByRole("heading", { level: 2, name: "Busiest tables" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View all" })).toBeInTheDocument();
    expect(screen.getByText("sales.orders")).toBeInTheDocument();
  });

  it("can sit one level lower in the outline", () => {
    render(
      <Card title="Properties" level={3}>
        <p>none</p>
      </Card>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Properties" })).toBeInTheDocument();
  });
});
