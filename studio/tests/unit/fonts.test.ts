// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tokens } from "../../src/tokens/tokens.ts";
import { mappedCodePoints } from "./woff2.ts";

const TOKENS_DIR = new URL("../../src/tokens/", import.meta.url);
const FONTS_CSS = readFileSync(new URL("fonts.css", TOKENS_DIR), "utf8");

/** The non-ASCII characters the Studio v2 boards draw: ₹, the arrows, and the rest. */
const UI_GLYPHS = ["₹", "→", "↑", "↓", "↵", "⇧", "⌘", "·", "×", "–", "—", "•", "…", "−", "≥"];

/**
 * The glyphs neither shipped subset draws, by family. They fall back to the system font in the
 * stack (system-ui or ui-monospace), never to a second web font. Update this list, and the
 * report, if the fonts change.
 */
const FALL_BACK: Record<string, readonly string[]> = {
  Geist: ["→", "↵", "⇧", "⌘", "≥"],
  "Geist Mono": ["→", "↵", "⇧", "⌘", "≥"],
};

interface Face {
  readonly family: string;
  readonly url: URL;
  readonly ranges: readonly (readonly [number, number])[];
  readonly display: string | undefined;
}

function faces(css: string): Face[] {
  return [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map(([, body = ""]) => {
    const family = /font-family:\s*"([^"]+)"/.exec(body)?.[1] ?? "";
    const url = /url\("([^"]+)"\)/.exec(body)?.[1] ?? "";
    const range = /unicode-range:\s*([^;]+);/.exec(body)?.[1] ?? "";
    const ranges = range.split(",").map((part) => {
      const [low = "0", high = low] = part.trim().replace(/^U\+/i, "").split("-");
      return [Number.parseInt(low, 16), Number.parseInt(high, 16)] as const;
    });
    return {
      family,
      url: new URL(url, TOKENS_DIR),
      ranges,
      display: /font-display:\s*(\w+)/.exec(body)?.[1],
    };
  });
}

const FACES = faces(FONTS_CSS);
const glyphs = new Map(FACES.map((face) => [face, mappedCodePoints(readFileSync(face.url))]));

/** Whether `family` draws `character` from a shipped file: in a face's range and its cmap. */
function draws(family: string, character: string): boolean {
  const code = character.codePointAt(0) ?? 0;
  const face = FACES.find(
    (candidate) =>
      candidate.family === family &&
      candidate.ranges.some(([low, high]) => code >= low && code <= high),
  );
  return face !== undefined && (glyphs.get(face)?.has(code) ?? false);
}

describe("self-hosted fonts", () => {
  it("ships Geist and Geist Mono, latin and latin-ext only, with font-display swap", () => {
    expect(
      FACES.map((face) => [face.family, face.url.pathname.split("/").pop(), face.display]),
    ).toEqual([
      ["Geist", "geist-latin-ext-wght-normal.woff2", "swap"],
      ["Geist", "geist-latin-wght-normal.woff2", "swap"],
      ["Geist Mono", "geist-mono-latin-ext-wght-normal.woff2", "swap"],
      ["Geist Mono", "geist-mono-latin-wght-normal.woff2", "swap"],
    ]);
  });

  it("draws plain ASCII from the latin subset", () => {
    for (const family of ["Geist", "Geist Mono"]) {
      expect(draws(family, "A"), family).toBe(true);
      expect(draws(family, "9"), family).toBe(true);
    }
  });

  it.each(["Geist", "Geist Mono"])("draws ₹ from the shipped %s files", (family) => {
    expect(draws(family, "₹")).toBe(true);
  });

  it.each(["Geist", "Geist Mono"])("records which UI glyphs %s lacks", (family) => {
    expect(UI_GLYPHS.filter((glyph) => !draws(family, glyph))).toEqual(FALL_BACK[family]);
  });

  it("falls back to system fonts, never a second web font", () => {
    expect(tokens["--font-sans"]).toBe('"Geist", system-ui, sans-serif');
    expect(tokens["--font-mono"]).toMatch(/^"Geist Mono", ui-monospace, .*monospace$/);
    expect(new Set(FACES.map((face) => face.family))).toEqual(new Set(["Geist", "Geist Mono"]));
  });

  it("ships each font's OFL licence unchanged in the bundle", () => {
    const pairs = [
      ["Geist-OFL.txt", "@fontsource-variable/geist/LICENSE"],
      ["GeistMono-OFL.txt", "@fontsource-variable/geist-mono/LICENSE"],
    ];
    for (const [shipped, original] of pairs) {
      const bundle = readFileSync(
        new URL(`../../public/licenses/${shipped}`, import.meta.url),
        "utf8",
      );
      const source = readFileSync(
        new URL(`../../node_modules/${original}`, import.meta.url),
        "utf8",
      );
      expect(bundle, shipped).toBe(source);
      expect(bundle).toContain("SIL Open Font License, Version 1.1");
    }
  });
});
