/**
 * Whiteout's tokens for code that can't read CSS, such as SVG charts and the contrast test.
 * Every entry mirrors tokens.css exactly; tokens.test.ts fails if they drift apart.
 */
export const tokens = {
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
  "--color-on-ink": "#ffffff",
  "--color-accent-on-ink": "var(--color-accent-3)",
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
  "--color-neutral": "#474d55",
  "--color-neutral-bg": "#ffffff",
  "--color-neutral-line": "#d2d6da",
  "--color-selected": "var(--color-accent-0)",
  "--color-dot-ok": "#17b26a",
  "--color-sql-keyword": "var(--color-accent)",
  "--color-sql-function": "var(--color-violet)",
  "--color-sql-string": "var(--color-ok)",
  "--color-sql-number": "var(--color-warn)",
  "--color-sql-comment": "var(--color-fg-3)",
  "--color-chart-psql": "var(--color-accent)",
  "--color-chart-bi": "var(--color-accent-3)",
  "--color-chart-agents": "#7a5af8",
  "--color-chart-slack": "var(--color-glint)",
  "--color-focus-ring": "var(--color-accent)",
  "--font-sans": '"Geist", system-ui, sans-serif',
  "--font-mono": '"Geist Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  "--font-size-label": "10.5px",
  "--font-size-tag": "10.5px",
  "--font-size-kbd": "11px",
  "--font-size-data": "12.5px",
  "--font-size-secondary": "13px",
  "--font-size-tree": "13.5px",
  "--font-size-body": "14px",
  "--font-size-lead": "14.5px",
  "--font-size-card-title": "15px",
  "--font-size-wordmark": "18px",
  "--font-size-page-title": "30px",
  "--font-size-metric": "32px",
  "--font-weight-regular": "400",
  "--font-weight-medium": "500",
  "--font-weight-semibold": "600",
  "--tracking-label": "0.08em",
  "--tracking-tag": "0.06em",
  "--tracking-card-title": "-0.015em",
  "--tracking-wordmark": "-0.04em",
  "--tracking-page-title": "-0.035em",
  "--tracking-metric": "-0.04em",
  "--line-height-body": "1.5",
  "--line-height-title": "1.1",
  "--line-height-metric": "1.05",
  "--line-height-code": "1.75",
  "--size-control": "36px",
  "--size-control-small": "30px",
  "--size-nav-item": "34px",
  "--size-tab": "42px",
  "--size-table-header": "38px",
  "--size-row": "46px",
  "--size-tree-node": "30px",
  "--size-tag": "20px",
  "--size-dot": "7px",
  "--size-sidebar": "236px",
  "--size-icon": "16px",
  "--size-icon-small": "15px",
  "--size-mark": "24px",
  "--size-mark-large": "40px",
  "--size-progress": "4px",
  "--size-kbd": "18px",
  "--size-underline": "2px",
  "--radius": "2px",
  "--radius-dot": "1px",
  "--border-width": "1px",
  "--shadow-overlay": "0 1px 2px rgba(15, 18, 22, 0.05), 0 28px 56px -30px rgba(15, 18, 22, 0.3)",
  "--pattern-dot-grid": "radial-gradient(rgba(15, 18, 22, 0.09) 1px, transparent 1.2px)",
  "--pattern-dot-grid-size": "16px",
  "--space-2": "2px",
  "--space-4": "4px",
  "--space-6": "6px",
  "--space-8": "8px",
  "--space-10": "10px",
  "--space-12": "12px",
  "--space-14": "14px",
  "--space-16": "16px",
  "--space-18": "18px",
  "--space-20": "20px",
  "--space-24": "24px",
  "--space-28": "28px",
  "--space-32": "32px",
  "--space-40": "40px",
  "--focus-ring-width": "2px",
  "--focus-ring-offset": "2px",
  "--duration-fast": "120ms",
} as const;

/** A token's name, such as `--color-ink`. */
export type TokenName = keyof typeof tokens;

/** A colour token's name, such as `--color-ink`. */
export type ColorToken = Extract<TokenName, `--color-${string}`>;

/** `var(--name)`, for SVG attributes and other places that take a CSS value. */
export function cssVar(name: TokenName): string {
  return `var(${name})`;
}

/** A colour token's hex value, following `var()` references to other tokens. */
export function colorValue(name: ColorToken): string {
  let value: string = tokens[name];
  for (let hops = 0; hops < 4; hops += 1) {
    const reference = /^var\((--color-[\w-]+)\)$/.exec(value)?.[1];
    if (reference === undefined || !(reference in tokens)) {
      return value;
    }
    value = tokens[reference as ColorToken];
  }
  throw new Error(`${name} refers to other tokens more than four times over.`);
}
