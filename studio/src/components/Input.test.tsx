import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Input } from "./Input";

describe("Input", () => {
  it("is named by its visible label", () => {
    render(<Input label="Principal" defaultValue="bi-reader" />);
    expect(screen.getByRole("textbox", { name: "Principal" })).toHaveValue("bi-reader");
    expect(screen.getByText("Principal").tagName).toBe("LABEL");
  });

  it("marks itself invalid and points to the reason", () => {
    render(
      <Input label="Principal" error="No principal is named bi-writer. Check the spelling." />,
    );
    const field = screen.getByRole("textbox", { name: "Principal" });
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription(
      "No principal is named bi-writer. Check the spelling.",
    );
  });
});
