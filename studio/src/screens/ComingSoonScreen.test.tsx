import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ComingSoonScreen } from "./ComingSoonScreen";

describe("ComingSoonScreen", () => {
  it("names the destination and says it is coming", () => {
    render(<ComingSoonScreen title="Catalog" />);
    expect(screen.getByRole("heading", { level: 1, name: "Catalog" })).toBeInTheDocument();
    expect(screen.getByText(/coming soon/i)).toBeInTheDocument();
  });

  it("names the browser tab after the destination", () => {
    render(<ComingSoonScreen title="Queries" />);
    expect(document.title).toBe("Queries · Iceblink Studio");
  });
});
