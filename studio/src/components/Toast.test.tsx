import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Toast } from "./Toast";

describe("Toast", () => {
  it("is a polite live region even before any message arrives", () => {
    render(<Toast messages={[]} onDismiss={vi.fn()} />);
    expect(screen.getByRole("list", { name: "Notifications" })).toHaveAttribute(
      "aria-live",
      "polite",
    );
  });

  it("shows each message with a way to dismiss it", () => {
    const onDismiss = vi.fn();
    render(<Toast messages={[{ id: "1", text: "Copied sales.orders" }]} onDismiss={onDismiss} />);
    expect(screen.getByText("Copied sales.orders")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss: Copied sales.orders" }));
    expect(onDismiss).toHaveBeenCalledWith("1");
  });
});
