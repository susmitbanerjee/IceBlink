// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("../../src/", import.meta.url));

/** Only popovers and dialogs float above the page with a shadow. */
const MAY_CAST_SHADOWS = new Set(["Popover.module.css", "Dialog.module.css"]);
const RADII = new Set(["var(--radius)", "0", "var(--radius-dot)"]);

interface Declaration {
  readonly file: string;
  readonly property: string;
  readonly value: string;
}

function modules(): string[] {
  return readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".module.css"))
    .map((path) => join(SRC, path));
}

function declarations(file: string): Declaration[] {
  const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  return [...css.matchAll(/([a-z-]+)\s*:\s*([^;{}]+);/g)].map(([, property = "", value = ""]) => ({
    file: basename(file),
    property,
    value: value.replace(/\s+/g, " ").trim(),
  }));
}

const all = modules().flatMap(declarations);
const show = (found: readonly Declaration[]) =>
  found.map((item) => `${item.file}: ${item.property}: ${item.value}`);

describe("CSS Module style rules", () => {
  it("finds the component styles", () => {
    expect(modules().length).toBeGreaterThan(25);
  });

  it("uses one radius: var(--radius), 0, or the dot's 1px", () => {
    const wrong = all.filter((item) => /radius$/.test(item.property) && !RADII.has(item.value));
    expect(show(wrong)).toEqual([]);
  });

  it("casts no shadow outside Popover and Dialog", () => {
    const wrong = all.filter(
      (item) => item.property === "box-shadow" && !MAY_CAST_SHADOWS.has(item.file),
    );
    expect(show(wrong)).toEqual([]);
  });

  it("takes colours from tokens, never raw values", () => {
    const wrong = all.filter((item) =>
      /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch)\(/i.test(item.value),
    );
    expect(show(wrong)).toEqual([]);
  });

  it("takes font sizes from tokens", () => {
    const wrong = all.filter(
      (item) =>
        item.property === "font-size" &&
        !/^(var\(--font-size-|calc\(var\(--font-size-)/.test(item.value),
    );
    expect(show(wrong)).toEqual([]);
  });

  it("never sets text in the decorative colours fg-4 or glint", () => {
    const wrong = all.filter(
      (item) => item.property === "color" && /--color-(fg-4|glint)\b/.test(item.value),
    );
    expect(show(wrong)).toEqual([]);
  });
});
