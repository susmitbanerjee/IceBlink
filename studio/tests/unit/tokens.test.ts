// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tokens } from "../../src/tokens/tokens.ts";

const CSS = readFileSync(new URL("../../src/tokens/tokens.css", import.meta.url), "utf8");

/** Every custom property declared in tokens.css, value whitespace collapsed. */
function declared(css: string): Record<string, string> {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  return Object.fromEntries(
    [...withoutComments.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, name = "", value = ""]) => [
      name,
      value.replace(/\s+/g, " ").trim(),
    ]),
  );
}

describe("tokens", () => {
  it("tokens.ts mirrors tokens.css exactly, name for name and value for value", () => {
    expect(declared(CSS)).toEqual({ ...tokens });
  });

  it("has every colour the Whiteout brief names, at its exact value", () => {
    const brief: Record<string, string> = {
      "--color-paper": "#f6f7f8",
      "--color-surface": "#ffffff",
      "--color-sub": "#fafbfb",
      "--color-hover": "#f0f2f4",
      "--color-hover-2": "#e5e8eb",
      "--color-ink": "#0f1216",
      "--color-fg-2": "#474d55",
      "--color-fg-3": "#646b74",
      "--color-fg-4": "#9ba1a9",
      "--color-line": "#e3e6e9",
      "--color-line-2": "#d2d6da",
      "--color-line-3": "#b9bec4",
      "--color-accent": "#0b62c4",
      "--color-accent-7": "#084b98",
      "--color-accent-5": "#2d7fe0",
      "--color-accent-3": "#8cbcf2",
      "--color-accent-1": "#d4e6fb",
      "--color-accent-0": "#edf5fe",
      "--color-glint": "#f2b53a",
      "--color-ok": "#13773f",
      "--color-ok-bg": "#edf7f1",
      "--color-ok-line": "#c4e5d1",
      "--color-warn": "#a8510a",
      "--color-warn-bg": "#fdf6ec",
      "--color-warn-line": "#f3d9b1",
      "--color-err": "#b42318",
      "--color-err-bg": "#fdf2f1",
      "--color-err-line": "#f3cfcb",
      "--color-violet": "#5925dc",
      "--color-violet-bg": "#f4f1fe",
      "--color-violet-line": "#dcd3fb",
      "--color-chart-agents": "#7a5af8",
    };
    for (const [name, value] of Object.entries(brief)) {
      expect(tokens[name as keyof typeof tokens], name).toBe(value);
    }
  });
});
