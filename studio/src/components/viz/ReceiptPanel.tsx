import { useState } from "react";
import type { FilesResponse, Receipt } from "../../api/types.gen";
import { Button } from "../Button";
import { classNames } from "../classNames";
import { DataTable } from "../DataTable";
import { KeyValue, type KeyValueItem } from "../KeyValue";
import { Progress } from "../Progress";
import { ChartFigure } from "./ChartFigure";
import { FileMap } from "./FileMap";
import {
  formatBytes,
  formatClock,
  formatCount,
  formatDuration,
  formatFull,
  plural,
} from "./format";
import styles from "./ReceiptPanel.module.css";
import { receiptMeasures, receiptText } from "./receiptText";

interface ReceiptPanelProps {
  readonly queryId: string;
  readonly receipt: Receipt;
  /** "compact" for the SQL inspector, "full" for the Queries detail. */
  readonly size?: "compact" | "full";
  /** The table's files, to show which were read on a file map. */
  readonly files?: FilesResponse;
}

const PHASES = [
  ["planningMs", "Planning", styles.planning],
  ["metadataMs", "Metadata", styles.metadata],
  ["scanMs", "Scan", styles.scan],
  ["executionMs", "Execution", styles.execution],
] as const;

type Copied = "nothing" | "query" | "receipt" | "failed";
const COPIED: Readonly<Record<Copied, string>> = {
  nothing: "",
  query: "Copied the query ID",
  receipt: "Copied the receipt as text",
  failed: "Couldn't reach the clipboard. Select the text and copy it instead.",
};

/** What a query read and where its time went: snapshot, files, bytes, rows and phases. */
export function ReceiptPanel({ queryId, receipt, size = "compact", files }: ReceiptPanelProps) {
  const [copied, setCopied] = useState<Copied>("nothing");
  const read = receipt.tables.reduce((n, table) => n + table.filesRead, 0);
  const total = receipt.tables.reduce((n, table) => n + table.filesTotal, 0);
  const snapshots = receipt.tables.map((table) => table.snapshotId).join(", ");
  const summary =
    receipt.tables.length === 0
      ? `Read no files: it ended after ${formatDuration(receipt.elapsedMs)}, before any scan.`
      : `Read ${formatCount(read)} of ${plural(total, "file", "files")} from snapshot ${snapshots} in ${formatDuration(receipt.elapsedMs)}.`;
  const copy = (text: string, what: Copied) =>
    navigator.clipboard.writeText(text).then(
      () => setCopied(what),
      () => setCopied("failed"),
    );
  const items: KeyValueItem[] = [
    ...receipt.tables.map((table) => ({
      key: receipt.tables.length > 1 ? `${table.namespace}.${table.table}` : "Snapshot",
      value: (
        <span title={formatFull(table.committedAt)}>
          <span className={styles.mono}>{table.snapshotId}</span>
          <span
            className={styles.meta}
          >{` · ${formatClock(table.committedAt)}${table.committedBy === null ? "" : ` · ${table.committedBy}`}`}</span>
        </span>
      ),
    })),
    {
      key: "Read",
      value: `${formatBytes(receipt.bytesRead)} from storage · ${formatBytes(receipt.bytesFromCache)} from cache`,
    },
    { key: "Rows", value: formatCount(receipt.rows) },
    {
      key: "Query",
      value: (
        <span className={styles.query}>
          <span className={styles.mono}>{queryId}</span>
          <Button
            variant="quiet"
            size="small"
            icon="copy"
            aria-label="Copy query ID"
            onClick={() => copy(queryId, "query")}
          />
        </span>
      ),
    },
  ];
  if (size === "full") {
    items.push({
      key: "Policy",
      value: receipt.policies.length === 0 ? "none" : receipt.policies.join("; "),
    });
  }
  const measures = receiptMeasures(queryId, receipt);
  const timeLabel = PHASES.map(
    ([key, label]) => `${label} ${formatDuration(receipt.timing[key])}`,
  ).join(", ");

  return (
    <ChartFigure
      summary={summary}
      table={
        <DataTable
          label="Receipt"
          columns={[
            { key: "measure", label: "Measure" },
            { key: "value", label: "Value", mono: true },
          ]}
          rows={measures}
          rowKey={(row) => row.measure ?? ""}
          height={measures.length * 46 + 40}
        />
      }
    >
      <div className={styles.container}>
        <div className={classNames(styles.panel, size === "full" && styles.full)}>
          <section className={classNames(styles.section, styles.files)} aria-label="Files read">
            <div className={styles.headline}>
              <span className={styles.title}>Files read</span>
              <span>
                <strong className={styles.figure}>{formatCount(read)}</strong>{" "}
                <span className={styles.meta}>{`of ${formatCount(total)}`}</span>
              </span>
            </div>
            {files === undefined ? (
              <Progress
                label={`${formatCount(read)} of ${formatCount(total)} files read`}
                value={read}
                max={Math.max(total, 1)}
              />
            ) : (
              <FileMap
                files={files}
                mode="read"
                readIndexes={receipt.tables[0]?.fileIndexes ?? []}
                cell="small"
                bare
              />
            )}
          </section>
          <section className={styles.section} aria-label="Details">
            <KeyValue items={items} />
          </section>
          <section className={styles.section} aria-label="Time">
            <div className={styles.headline}>
              <span className={styles.title}>Time</span>
              <strong className={styles.figure}>{formatDuration(receipt.elapsedMs)}</strong>
            </div>
            <div className={styles.bar} role="img" aria-label={timeLabel}>
              {PHASES.map(([key, , className]) => (
                <span
                  key={key}
                  className={className}
                  style={{
                    inlineSize: `${(receipt.timing[key] / Math.max(receipt.elapsedMs, 1)) * 100}%`,
                  }}
                />
              ))}
            </div>
            <ul className={styles.phases}>
              {PHASES.map(([key, label, className]) => (
                <li key={key}>
                  <span className={classNames(styles.key, className)} aria-hidden="true" />
                  <span className={styles.phase}>{label}</span>
                  <span className={styles.mono}>{formatDuration(receipt.timing[key])}</span>
                </li>
              ))}
            </ul>
          </section>
          <div className={styles.actions}>
            <Button
              size="small"
              icon="copy"
              onClick={() => copy(receiptText(queryId, receipt), "receipt")}
            >
              Copy as text
            </Button>
            <span className={styles.status} role="status">
              {COPIED[copied]}
            </span>
          </div>
        </div>
      </div>
    </ChartFigure>
  );
}
