// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NEVER_TEXT, NON_TEXT_PAIRS, type Pair, ratio, TEXT_PAIRS } from "./contrast";

const label = (pair: Pair) => `${pair.fg} on ${pair.bg} (${pair.use})`;

describe("Whiteout contrast", () => {
  it("matches the ratios the system sheet states", () => {
    const at = (fg: Pair["fg"], bg: Pair["bg"]) => ratio({ fg, bg, use: "" }).toFixed(1);
    expect(at("--color-fg-3", "--color-paper")).toBe("5.0");
    expect(at("--color-fg-3", "--color-hover")).toBe("4.8");
    expect(at("--color-accent", "--color-paper")).toBe("5.5");
    expect(at("--color-ink", "--color-paper")).toBe("17.5");
  });

  it.each(TEXT_PAIRS.map((pair) => [label(pair), pair] as const))(
    "text %s reaches 4.5:1",
    (_, pair) => {
      expect(ratio(pair)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(NEVER_TEXT.map((pair) => [label(pair), pair] as const))(
    "%s fails as text, so it is never text",
    (_, pair) => {
      expect(ratio(pair)).toBeLessThan(4.5);
    },
  );

  it("lists the non-text pairs under 3:1, so the controls they mark carry a visible label", () => {
    const failing = NON_TEXT_PAIRS.filter((pair) => ratio(pair) < 3).map(label);
    expect(failing).toEqual([
      "--color-line-2 on --color-surface (control border (input, button))",
      "--color-line-2 on --color-paper (control border on paper)",
      "--color-line on --color-paper (search field border)",
    ]);
  });
});
