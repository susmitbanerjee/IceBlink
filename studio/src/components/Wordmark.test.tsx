import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Wordmark } from "./Wordmark";

describe("Wordmark", () => {
  it("reads as the single word iceblink, with blink set apart", () => {
    render(<Wordmark />);
    const word = screen.getByText((_, element) => element?.textContent === "iceblink", {
      selector: "span",
      ignore: "span span",
    });
    expect(word).toBeInTheDocument();
    expect(screen.getByText("blink").tagName).toBe("SPAN");
  });
});
