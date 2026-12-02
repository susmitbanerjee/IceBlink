import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Kbd } from "./Kbd";

describe("Kbd", () => {
  it("shows plain keys as they are", () => {
    render(<Kbd keys="Esc" />);
    expect(screen.getByText("Esc").tagName).toBe("KBD");
  });

  it("gives symbols a spoken name and hides the symbols from screen readers", () => {
    render(
      <button type="button">
        Run all <Kbd keys="⌘⇧↵" label="Command Shift Enter" tone="dark" />
      </button>,
    );
    expect(screen.getByRole("button", { name: "Run all Command Shift Enter" })).toBeInTheDocument();
    expect(screen.getByText("⌘⇧↵").closest("[aria-hidden='true']")).not.toBeNull();
  });
});
