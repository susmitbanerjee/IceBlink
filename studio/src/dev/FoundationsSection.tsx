import { type ColorToken, colorValue, cssVar } from "../tokens/tokens";
import styles from "./FoundationsSection.module.css";
import { GallerySection } from "./GallerySection";

const SWATCHES: readonly (readonly [ColorToken, string, string])[] = [
  ["--color-paper", "Paper", "App background"],
  ["--color-surface", "Surface", "Cards, inputs"],
  ["--color-sub", "Sub", "Table heads, panes"],
  ["--color-hover", "Hover", "Hover, neutral fills"],
  ["--color-line", "Line", "Hairlines"],
  ["--color-line-2", "Line 2", "Control borders"],
  ["--color-ink", "Ink", "Text, primary button"],
  ["--color-fg-2", "Ink 2", "Secondary text"],
  ["--color-fg-3", "Ink 3", "Labels, meta"],
  ["--color-fg-4", "Ink 4", "Decorative only"],
  ["--color-accent", "Blink", "Data, links, selection"],
  ["--color-glint", "Glint", "Highlights only, never text"],
  ["--color-ok", "Pass", "On its tint"],
  ["--color-warn", "Warn", "On its tint"],
  ["--color-err", "Fail", "On its tint"],
  ["--color-violet", "Agent", "On its tint"],
];

const TYPE: readonly (readonly [string, string, string])[] = [
  ["Page title", "Geist 600 · 30 · −0.035em", "sales.orders"],
  ["Metric", "Geist 600 · 32 · −0.04em · tabular", "8,634"],
  ["Card title", "Geist 600 · 15 · −0.015em", "Queries by client"],
  ["Lead", "Geist 400 · 14.5", "acme-prod on ib-01 · read-only · AWS Glue in ap-south-1"],
  ["Body", "Geist 400 · 14/21", "Every answer names the snapshot and files behind it."],
  ["Secondary", "Geist 400 · 13", "Lag behind the latest commit"],
  ["Label", "Geist Mono 500 · 10.5 · +0.08em · caps", "Snapshot lag"],
  ["Data", "Geist Mono 400 · 12.5", "8841 · 57 of 1,204 files · 1.03 s · ₹823.9 Cr"],
];

/** Colour and type, as the Whiteout system sheet shows them. */
export function FoundationsSection() {
  return (
    <GallerySection
      number="01"
      title="Foundations"
      description="Two inks do almost everything. Status colours sit on tinted chips with text, never colour alone."
    >
      <ul className={styles.swatches}>
        {SWATCHES.map(([token, name, use]) => (
          <li key={token} className={styles.swatch}>
            <span className={styles.chip} style={{ background: cssVar(token) }} />
            <span className={styles.caption}>
              <strong className={styles.name}>{name}</strong>
              <span className={styles.hex}>{colorValue(token).toUpperCase()}</span>
              <span className={styles.use}>{use}</span>
            </span>
          </li>
        ))}
      </ul>
      <dl className={styles.type}>
        {TYPE.map(([role, spec, sample]) => (
          <div key={role} className={styles.typeRow}>
            <dt className={styles.role}>{role}</dt>
            <dd className={styles.spec}>{spec}</dd>
            <dd className={styles.sample} data-role={role}>
              {sample}
            </dd>
          </div>
        ))}
      </dl>
    </GallerySection>
  );
}
