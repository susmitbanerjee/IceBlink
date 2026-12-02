import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./Button";

describe("Button", () => {
  it("is a plain button that doesn't submit forms unless asked", () => {
    render(<Button>Connect a client</Button>);
    expect(screen.getByRole("button", { name: "Connect a client" })).toHaveAttribute(
      "type",
      "button",
    );
  });

  it("calls onClick, and not while disabled", () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <Button variant="primary" icon="plus" onClick={onClick}>
        New query
      </Button>,
    );
    fireEvent.click(screen.getByRole("button", { name: "New query" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(
      <Button variant="primary" icon="plus" onClick={onClick} disabled>
        New query
      </Button>,
    );
    fireEvent.click(screen.getByRole("button", { name: "New query" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("takes its name from aria-label when it shows only an icon", () => {
    render(<Button variant="quiet" size="small" icon="refresh" aria-label="Refresh catalog" />);
    expect(screen.getByRole("button", { name: "Refresh catalog" })).toBeInTheDocument();
  });
});
