import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("says what isn't here, why, and offers the way to fill it", () => {
    render(
      <EmptyState title="No queries yet" action={<button type="button">Connect a client</button>}>
        <p>Queries from psql, BI tools and agents appear here as they run.</p>
      </EmptyState>,
    );
    expect(screen.getByText("No queries yet")).toBeInTheDocument();
    expect(screen.getByText(/appear here as they run/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Connect a client" })).toBeInTheDocument();
  });
});
