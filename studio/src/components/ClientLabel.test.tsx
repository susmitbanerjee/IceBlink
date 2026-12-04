import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ClientLabel } from "./ClientLabel";

describe("ClientLabel", () => {
  it.each([
    ["psql", "psql"],
    ["bi", "BI tool"],
    ["agents", "MCP agent"],
    ["slack", "Slack"],
    ["studio", "Studio"],
  ] as const)("names %s as %s, its colour square hidden from screen readers", (client, text) => {
    const { container } = render(<ClientLabel client={client} />);
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(container.querySelector("[aria-hidden='true']")).toBeInTheDocument();
  });
});
