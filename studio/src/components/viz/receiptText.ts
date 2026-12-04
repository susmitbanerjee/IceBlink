import type { Receipt } from "../../api/types.gen";

/**
 * A receipt as plain text, for "Copy as text": one aligned `key  value` line per fact, the layout
 * the CLI prints too. Numbers use en-US grouping and timestamps stay as the API sent them, so the
 * text is the same whoever copies it.
 */
const count = new Intl.NumberFormat("en-US");
const decimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const seconds = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const UNITS = ["B", "KB", "MB", "GB", "TB", "PB", "EB"];

function bytes(value: string): string {
  const total = BigInt(value);
  let unit = 0;
  let divisor = 1n;
  while (total >= divisor * 1024n && unit < UNITS.length - 1) {
    divisor *= 1024n;
    unit += 1;
  }
  return `${decimal.format(Number((total * 10n + divisor / 2n) / divisor) / 10)} ${UNITS[unit]}`;
}

function duration(milliseconds: number): string {
  return milliseconds < 1000
    ? `${count.format(Math.round(milliseconds))} ms`
    : `${seconds.format(milliseconds / 1000)} s`;
}

function line(key: string, value: string): string {
  return `${key.padEnd(10)}${value}`;
}

/** The receipt for query `queryId`, as the CLI prints it. */
export function receiptText(queryId: string, receipt: Receipt): string {
  const lines = [line("query", queryId)];
  for (const table of receipt.tables) {
    const by = table.committedBy === null ? "" : ` by ${table.committedBy}`;
    const share = table.filesTotal === 0 ? 0 : (table.filesRead / table.filesTotal) * 100;
    lines.push(
      line(
        "snapshot",
        `${table.namespace}.${table.table} @ ${table.snapshotId}, committed ${table.committedAt}${by}`,
      ),
    );
    lines.push(
      line(
        "files",
        `${count.format(table.filesRead)} of ${count.format(table.filesTotal)} read (${decimal.format(share)}%)`,
      ),
    );
  }
  const { timing } = receipt;
  lines.push(
    line(
      "bytes",
      `${bytes(receipt.bytesRead)} from storage, ${bytes(receipt.bytesFromCache)} from cache`,
    ),
    line("rows", count.format(BigInt(receipt.rows))),
    line(
      "time",
      `${duration(receipt.elapsedMs)}: planning ${duration(timing.planningMs)}, metadata ${duration(timing.metadataMs)}, scan ${duration(timing.scanMs)}, execution ${duration(timing.executionMs)}`,
    ),
    line("policy", receipt.policies.length === 0 ? "none" : receipt.policies.join("; ")),
  );
  return `${lines.join("\n")}\n`;
}

const PHASE_NAMES = [
  ["planningMs", "Planning"],
  ["metadataMs", "Metadata"],
  ["scanMs", "Scan"],
  ["executionMs", "Execution"],
] as const;

/** The receipt as measure and value rows, exactly as the API sent them, for its table view. */
export function receiptMeasures(
  queryId: string,
  receipt: Receipt,
): { readonly measure: string; readonly value: string }[] {
  return [
    ["Query ID", queryId],
    ...receipt.tables.flatMap((table) => [
      [
        `Snapshot of ${table.namespace}.${table.table}`,
        `${table.snapshotId}, committed ${table.committedAt}`,
      ],
      [
        `Files read of ${table.namespace}.${table.table}`,
        `${table.filesRead} of ${table.filesTotal}`,
      ],
    ]),
    ["Bytes from storage", receipt.bytesRead],
    ["Bytes from cache", receipt.bytesFromCache],
    ["Rows", receipt.rows],
    ...PHASE_NAMES.map(([key, label]) => [`${label} (ms)`, String(receipt.timing[key])]),
    ["Total (ms)", String(receipt.elapsedMs)],
  ].map(([measure, value]) => ({ measure: measure ?? "", value: value ?? "" }));
}
