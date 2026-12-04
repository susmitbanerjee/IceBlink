import type { FilesResponse, Snapshot } from "../api/types.gen";

/** The moment the design's story is told: 14:03:50 IST on 18 November 2026. */
export const STORY_NOW = "2026-11-18T14:03:50+05:30";

/** `count` appends, one a minute back from `now`, with one compaction 500 minutes back. */
export function manySnapshots(count: number, now = STORY_NOW): Snapshot[] {
  const end = Date.parse(now);
  return Array.from({ length: count }, (_, index) => ({
    id: String(100_000 - index),
    sequenceNumber: String(100_000 - index),
    parentId: String(99_999 - index),
    committedAt: new Date(end - index * 60_000).toISOString(),
    operation: index === 500 ? "replace" : "append",
    committedBy: "spark-etl",
    addedRows: "1000",
    removedRows: "0",
    addedFiles: 2,
    removedFiles: 0,
  }));
}

/** `count` data files over 30 partitions, sizes from 4 MB to 500 MB, for the FileMap timing. */
export function manyFiles(count: number): FilesResponse {
  const sizes: number[] = [];
  const rows: number[] = [];
  const partition: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const megabytes = 4 + ((index * 7919) % 496);
    sizes.push(megabytes * 1_048_576);
    rows.push(megabytes * 15_400);
    partition.push(Math.floor((index / count) * 30));
  }
  return {
    snapshotId: "8841",
    totalFiles: count,
    sampled: false,
    sizeBytes: sizes,
    rows,
    partition,
    partitions: Array.from(
      { length: 30 },
      (_, day) => `created_at_day=2026-11-${String(day + 1).padStart(2, "0")}`,
    ),
  };
}
