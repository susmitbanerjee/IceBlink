import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CodeBlock } from "./CodeBlock";

const SQL =
  "SELECT region,\n       count(*) AS orders\n  FROM sales.orders\n WHERE created_at >= now() - interval '7 days'\n LIMIT 10; -- newest";

describe("CodeBlock", () => {
  it("renders the SQL as text with every character kept", () => {
    const { container } = render(<CodeBlock sql={SQL} lineNumbers={false} />);
    expect(container.querySelector("code")?.textContent).toBe(`${SQL}\n`);
  });

  it("colours keywords, functions, strings, numbers and comments", () => {
    render(<CodeBlock sql={SQL} />);
    for (const text of ["SELECT", "count", "'7 days'", "10", "-- newest"]) {
      expect(screen.getByText(text).tagName).toBe("SPAN");
    }
  });

  it("numbers the lines in a gutter screen readers skip", () => {
    const { container } = render(<CodeBlock sql={SQL} />);
    const gutter = [...container.querySelectorAll("[aria-hidden='true']")].map(
      (number) => number.textContent,
    );
    expect(gutter).toEqual(["1", "2", "3", "4", "5"]);
  });

  it("shows untrusted text as text, never as markup", () => {
    const { container } = render(<CodeBlock sql={"SELECT '<img src=x onerror=alert(1)>'"} />);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("'<img src=x onerror=alert(1)>'")).toBeInTheDocument();
  });
});
