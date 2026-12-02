import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ErrorState } from "./ErrorState";

describe("ErrorState", () => {
  it("says what happened and what to do, and retries on request", () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        title="Studio couldn't load the catalog"
        detail="AWS Glue answered 503. Check that iceblink can reach it, then try again."
        onRetry={onRetry}
      />,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Studio couldn't load the catalog");
    expect(alert).toHaveTextContent("then try again");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("has no retry button when there is nothing to retry", () => {
    render(<ErrorState title="Access denied" detail="Ask an admin for a grant." />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
