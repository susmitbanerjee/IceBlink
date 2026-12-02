import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Tag, type TagTone } from "./Tag";

const tones: readonly TagTone[] = ["ok", "warn", "err", "accent", "violet", "neutral"];

describe("Tag", () => {
  it.each(tones)("says what it means in text in the %s tone", (tone) => {
    render(<Tag tone={tone}>Snapshot</Tag>);
    expect(screen.getByText("Snapshot")).toBeInTheDocument();
  });
});
