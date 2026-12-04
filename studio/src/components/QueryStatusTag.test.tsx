import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QueryStatusTag } from "./QueryStatusTag";

describe("QueryStatusTag", () => {
  it.each([
    ["running", "Running"],
    ["ok", "Done"],
    ["failed", "Failed"],
    ["cancelled", "Cancelled"],
    ["timeout", "Timed out"],
    ["refused", "Refused"],
  ] as const)("says %s as %s", (status, text) => {
    render(<QueryStatusTag status={status} />);
    expect(screen.getByText(text)).toBeInTheDocument();
  });
});
