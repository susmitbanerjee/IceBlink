import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Icon, type IconName } from "./Icon";

const names: readonly IconName[] = [
  "overview",
  "sql",
  "catalog",
  "queries",
  "access",
  "connect",
  "plus",
  "search",
  "chevron-down",
  "chevron-right",
  "sort-up",
  "sort-down",
  "table",
  "folder",
  "notebook",
  "refresh",
  "close",
  "alert",
  "empty",
  "copy",
];

describe("Icon", () => {
  it.each(names)("keeps the %s icon out of the accessibility tree", (name) => {
    const { container } = render(<Icon name={name} />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.querySelector("svg")?.childElementCount).toBeGreaterThan(0);
  });
});
