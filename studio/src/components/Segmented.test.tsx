import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Segmented } from "./Segmented";

type Range = "15m" | "1h" | "24h";

function RangePicker({ disabled = false }: { readonly disabled?: boolean }) {
  const [range, setRange] = useState<Range>("1h");
  return (
    <Segmented
      label="Range"
      options={[
        { value: "15m", label: "15 min" },
        { value: "1h", label: "1 h" },
        { value: "24h", label: "24 h" },
      ]}
      value={range}
      onChange={setRange}
      disabled={disabled}
    />
  );
}

// Arrow keys between the radios are the browser's own; tests/e2e/gallery.spec.ts covers them.
describe("Segmented", () => {
  it("is a named group of radio buttons with one chosen", () => {
    render(<RangePicker />);
    expect(screen.getByRole("group", { name: "Range" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "1 h" })).toBeChecked();
  });

  it("changes the choice", () => {
    render(<RangePicker />);
    fireEvent.click(screen.getByRole("radio", { name: "24 h" }));
    expect(screen.getByRole("radio", { name: "24 h" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "1 h" })).not.toBeChecked();
  });

  it("disables every choice at once", () => {
    render(<RangePicker disabled />);
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toBeDisabled();
    }
  });
});
