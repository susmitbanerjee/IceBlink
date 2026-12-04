import type { FilesResponse } from "../../api/types.gen";
import { DataTable } from "../DataTable";
import { sizeStep } from "./fileMapModel";

interface FileMapTableProps {
  readonly files: FilesResponse;
  /** File indexes in the map's drawing order. */
  readonly order: readonly number[];
  readonly mode: "read" | "size";
  readonly read: ReadonlySet<number>;
  /** The name of each size step, from FileMap's legend. */
  readonly sizeLabels: readonly string[];
}

/**
 * Every file of a FileMap as a table row, in the map's order. Its own component so the rows are
 * built only when someone asks for the table, not on every draw of the map.
 */
export function FileMapTable({ files, order, mode, read, sizeLabels }: FileMapTableProps) {
  const rows = order.map((index) => ({
    file: String(index + 1),
    partition: files.partitions[files.partition[index] ?? 0] ?? "",
    bytes: String(files.sizeBytes[index] ?? 0),
    rows: String(files.rows[index] ?? 0),
    state:
      mode === "read"
        ? read.has(index)
          ? "read"
          : "skipped"
        : (sizeLabels[sizeStep(files.sizeBytes[index] ?? 0)] ?? ""),
  }));
  return (
    <DataTable
      label="Data files"
      columns={[
        { key: "file", label: "File", numeric: true },
        { key: "partition", label: "Partition", mono: true },
        { key: "bytes", label: "Bytes", numeric: true },
        { key: "rows", label: "Rows", numeric: true },
        { key: "state", label: mode === "read" ? "Read" : "Size" },
      ]}
      rows={rows}
      rowKey={(row) => row.file ?? ""}
      height={320}
    />
  );
}
