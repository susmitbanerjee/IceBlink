/** A cell's value as the API sends it. bigint and decimal values arrive as strings. */
export type CellValue = string | null;

/** One row, by column key. */
export type DataRow = Readonly<Record<string, CellValue>>;

/** How a table is sorted. */
export interface SortOrder {
  readonly key: string;
  readonly direction: "ascending" | "descending";
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
const DECIMAL = /^[-+]?(\d+(\.\d*)?|\.\d+)$/;

interface Decimal {
  readonly negative: boolean;
  readonly whole: string;
  readonly fraction: string;
}

function decimal(text: string): Decimal {
  const body = text.replace(/^[-+]/, "");
  const [whole = "", fraction = ""] = body.split(".");
  return {
    negative: text.startsWith("-") && /[1-9]/.test(body),
    whole: whole.replace(/^0+/, ""),
    fraction: fraction.replace(/0+$/, ""),
  };
}

function compareMagnitude(a: Decimal, b: Decimal): number {
  if (a.whole.length !== b.whole.length) return a.whole.length - b.whole.length;
  if (a.whole !== b.whole) return a.whole < b.whole ? -1 : 1;
  const length = Math.max(a.fraction.length, b.fraction.length);
  const x = a.fraction.padEnd(length, "0");
  const y = b.fraction.padEnd(length, "0");
  return x === y ? 0 : x < y ? -1 : 1;
}

/**
 * Compares two decimal strings exactly, digit by digit, so a bigint or numeric never passes
 * through a JavaScript number. Text that isn't a decimal compares as text.
 */
export function compareDecimalStrings(a: string, b: string): number {
  if (!DECIMAL.test(a.trim()) || !DECIMAL.test(b.trim())) return collator.compare(a, b);
  const x = decimal(a.trim());
  const y = decimal(b.trim());
  if (x.negative !== y.negative) return x.negative ? -1 : 1;
  const magnitude = compareMagnitude(x, y);
  return x.negative ? -magnitude : magnitude;
}

/** The rows in `order`, nulls last either way. `numeric` columns compare as decimals. */
export function sortRows(
  rows: readonly DataRow[],
  order: SortOrder | undefined,
  numeric: boolean,
): readonly DataRow[] {
  if (order === undefined) return rows;
  const sign = order.direction === "ascending" ? 1 : -1;
  const compare = numeric ? compareDecimalStrings : collator.compare;
  return [...rows].sort((left, right) => {
    const a = left[order.key] ?? null;
    const b = right[order.key] ?? null;
    if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
    return sign * compare(a, b);
  });
}
