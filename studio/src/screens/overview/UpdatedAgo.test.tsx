import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UpdatedAgo } from "./UpdatedAgo";

afterEach(() => {
  vi.useRealTimers();
});

describe("UpdatedAgo", () => {
  it("counts up each second from when the data arrived", () => {
    vi.useFakeTimers({ now: 1_000_000 });
    render(<UpdatedAgo at={1_000_000} refresh="ok" />);
    expect(screen.getByText("updated just now")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.getByText("updated 4 s ago")).toBeInTheDocument();
  });

  it("says when the last refresh failed, so old numbers never look live", () => {
    vi.useFakeTimers({ now: 1_060_000 });
    render(<UpdatedAgo at={1_000_000} refresh="failed" />);
    expect(screen.getByText("updated 1 min ago; the last refresh failed")).toBeInTheDocument();
  });
});
