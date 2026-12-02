import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Tooltip } from "./Tooltip";

function renderTooltip() {
  render(
    <Tooltip text="Reload the catalog from AWS Glue">
      <button type="button" aria-label="Refresh catalog" />
    </Tooltip>,
  );
  return screen.getByRole("button", { name: "Refresh catalog" });
}

describe("Tooltip", () => {
  it("describes its trigger and stays hidden until asked", () => {
    const trigger = renderTooltip();
    expect(trigger).toHaveAccessibleDescription("Reload the catalog from AWS Glue");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("opens on keyboard focus and closes with Escape", () => {
    const trigger = renderTooltip();
    fireEvent.focus(trigger);
    expect(screen.getByRole("tooltip")).toHaveTextContent("Reload the catalog from AWS Glue");
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("opens on hover and closes when the pointer leaves", () => {
    const trigger = renderTooltip();
    fireEvent.mouseEnter(trigger);
    expect(screen.getByRole("tooltip")).toBeVisible();
    fireEvent.mouseLeave(trigger);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});
