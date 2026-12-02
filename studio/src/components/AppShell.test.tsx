import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppShell } from "./AppShell";

describe("AppShell", () => {
  it("frames the sidebar and the main content, with a skip link first", () => {
    render(
      <AppShell sidebar={<nav aria-label="Studio" />}>
        <h1>Overview</h1>
      </AppShell>,
    );
    const links = screen.getAllByRole("link");
    expect(links[0]).toHaveAccessibleName("Skip to content");
    expect(links[0]).toHaveAttribute("href", "#main");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
    expect(screen.getByRole("navigation", { name: "Studio" })).toBeInTheDocument();
  });
});
