import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Router } from "wouter";
import { ButtonLink } from "./ButtonLink";

describe("ButtonLink", () => {
  it("is a link under Studio's base, drawn as a button", () => {
    render(
      <Router base="/studio">
        <ButtonLink href="/connect" icon="connect">
          Connect a client
        </ButtonLink>
      </Router>,
    );
    const link = screen.getByRole("link", { name: "Connect a client" });
    expect(link).toHaveAttribute("href", "/studio/connect");
    expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
