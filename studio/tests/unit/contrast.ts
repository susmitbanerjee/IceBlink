import { type ColorToken, colorValue } from "../../src/tokens/tokens.ts";

/** A foreground on a background, and where Studio puts it. */
export interface Pair {
  readonly fg: ColorToken;
  readonly bg: ColorToken;
  readonly use: string;
}

/** Every pair where Studio draws text. Each must reach 4.5:1 (WCAG 2.2 AA, 1.4.3). */
export const TEXT_PAIRS: readonly Pair[] = [
  ...(
    [
      "--color-paper",
      "--color-surface",
      "--color-sub",
      "--color-hover",
      "--color-selected",
    ] as const
  ).flatMap(
    (bg) =>
      [
        { fg: "--color-ink", bg, use: "text" },
        { fg: "--color-fg-2", bg, use: "secondary text, quiet buttons" },
        { fg: "--color-fg-3", bg, use: "labels, meta, line numbers" },
      ] as const,
  ),
  { fg: "--color-ink", bg: "--color-hover-2", use: "text on a pressed fill" },
  { fg: "--color-fg-2", bg: "--color-hover-2", use: "disabled segmented choice" },
  ...(
    [
      "--color-paper",
      "--color-surface",
      "--color-sub",
      "--color-hover",
      "--color-selected",
    ] as const
  ).map((bg) => ({ fg: "--color-accent", bg, use: "links, SQL keywords, data" }) as const),
  { fg: "--color-accent-7", bg: "--color-surface", use: "link hover" },
  { fg: "--color-accent-7", bg: "--color-paper", use: "link hover" },
  { fg: "--color-accent", bg: "--color-accent-0", use: "accent tag" },
  { fg: "--color-on-ink", bg: "--color-ink", use: "primary button, tooltip, toast" },
  { fg: "--color-on-ink", bg: "--color-fg-2", use: "primary button hover" },
  { fg: "--color-accent-on-ink", bg: "--color-ink", use: "accent on dark" },
  { fg: "--color-ok", bg: "--color-ok-bg", use: "ok tag" },
  { fg: "--color-warn", bg: "--color-warn-bg", use: "warn tag" },
  { fg: "--color-err", bg: "--color-err-bg", use: "err tag, error state" },
  { fg: "--color-violet", bg: "--color-violet-bg", use: "violet tag" },
  { fg: "--color-neutral", bg: "--color-neutral-bg", use: "neutral tag" },
  { fg: "--color-sql-string", bg: "--color-surface", use: "SQL string" },
  { fg: "--color-sql-number", bg: "--color-surface", use: "SQL number" },
  { fg: "--color-sql-function", bg: "--color-surface", use: "SQL function" },
  { fg: "--color-sql-comment", bg: "--color-surface", use: "SQL comment" },
  { fg: "--color-ok", bg: "--color-surface", use: "healthy metric value" },
  { fg: "--color-err", bg: "--color-surface", use: "field error" },
];

/** Pairs that must never be text: they fail 4.5:1, and the style test keeps them out. */
export const NEVER_TEXT: readonly Pair[] = [
  { fg: "--color-fg-3", bg: "--color-hover-2", use: "fg-3 is never set on hover-2" },
  { fg: "--color-fg-4", bg: "--color-paper", use: "decorative only" },
  { fg: "--color-glint", bg: "--color-paper", use: "decorative only" },
  { fg: "--color-dot-ok", bg: "--color-surface", use: "status dot, always beside text" },
];

/** Pairs where a colour marks a control or state without text. Each needs 3:1 (1.4.11). */
export const NON_TEXT_PAIRS: readonly Pair[] = [
  { fg: "--color-focus-ring", bg: "--color-paper", use: "focus ring" },
  { fg: "--color-focus-ring", bg: "--color-surface", use: "focus ring" },
  { fg: "--color-ink", bg: "--color-surface", use: "selected tab underline, segmented choice" },
  { fg: "--color-accent", bg: "--color-hover", use: "progress fill on its track" },
  { fg: "--color-line-2", bg: "--color-surface", use: "control border (input, button)" },
  { fg: "--color-line-2", bg: "--color-paper", use: "control border on paper" },
  { fg: "--color-line", bg: "--color-paper", use: "search field border" },
];

function channel(hex: string, offset: number): number {
  const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of a #rrggbb colour. */
export function luminance(hex: string): number {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`${hex} isn't a #rrggbb colour`);
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

/** The WCAG contrast ratio between two token colours. */
export function ratio(pair: Pair): number {
  const [a, b] = [luminance(colorValue(pair.fg)), luminance(colorValue(pair.bg))];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** The pairs as a Markdown table, for the report: ratio, need and verdict. */
export function contrastTable(): string {
  const rows = [
    ...TEXT_PAIRS.map((pair) => [pair, 4.5] as const),
    ...NON_TEXT_PAIRS.map((pair) => [pair, 3] as const),
    ...NEVER_TEXT.map((pair) => [pair, 4.5] as const),
  ].map(([pair, need]) => {
    const value = ratio(pair);
    const verdict = value >= need ? "pass" : NEVER_TEXT.includes(pair) ? "never text" : "FAIL";
    return `| ${pair.fg} | ${pair.bg} | ${value.toFixed(2)}:1 | ${need}:1 | ${verdict} | ${pair.use} |`;
  });
  return [
    "| Foreground | Background | Ratio | Needs | Result | Where |",
    "|---|---|---|---|---|---|",
    ...rows,
  ].join("\n");
}
