import { describe, expect, it } from "vitest";
import type { FilesResponse } from "../../api/types.gen";
import {
  CELLS,
  cellAt,
  cellPaths,
  columnsFor,
  fileOrder,
  outlinePath,
  SMALL_FILE_BYTES,
  sizeStep,
} from "./fileMapModel";

const MB = 1024 * 1024;
const files: FilesResponse = {
  snapshotId: "8841",
  totalFiles: 5,
  sampled: false,
  sizeBytes: [300 * MB, 10 * MB, 100 * MB, 40 * MB, 200 * MB],
  rows: [1, 2, 3, 4, 5],
  partition: [1, 0, 1, 0, 0],
  partitions: ["day=1", "day=2"],
};

describe("file map model", () => {
  it("orders files by partition, then by position", () => {
    expect(fileOrder(files)).toEqual([1, 3, 4, 0, 2]);
  });

  it.each([
    [471, CELLS.large, 43],
    [320, CELLS.large, 29],
    [9, CELLS.large, 1],
    [0, CELLS.large, 1],
    [235, CELLS.small, 43],
  ])("fits cells across %d px", (width, cell, columns) => {
    expect(columnsFor(width, cell)).toBe(columns);
  });

  it.each([
    [0, 0],
    [SMALL_FILE_BYTES - 1, 0],
    [SMALL_FILE_BYTES, 1],
    [100 * MB, 2],
    [200 * MB, 3],
    [256 * MB, 4],
    [5000 * MB, 4],
  ])("puts %d bytes in size step %d", (bytes, step) => {
    expect(sizeStep(bytes)).toBe(step);
  });

  it("draws every cell once, in the path of its class", () => {
    const paths = cellPaths(
      fileOrder(files),
      2,
      CELLS.large,
      (file) => (file % 2 === 0 ? 0 : 1),
      2,
    );
    const cells = paths.map((path) => path.split("M").length - 1);
    expect(cells).toEqual([3, 2]);
    expect(paths[1]?.startsWith("M1.5 0h6")).toBe(true);
  });

  it("outlines only the picked cells", () => {
    const outline = outlinePath(
      fileOrder(files),
      2,
      CELLS.large,
      (file) => (files.sizeBytes[file] ?? 0) < SMALL_FILE_BYTES,
    );
    expect(outline.split("M").length - 1).toBe(1);
  });

  it("finds the cell under the pointer, and nothing in the gaps", () => {
    expect(cellAt(3, 3, 2, CELLS.large, 5)).toBe(0);
    expect(cellAt(14, 3, 2, CELLS.large, 5)).toBe(1);
    expect(cellAt(10, 3, 2, CELLS.large, 5)).toBeUndefined();
    expect(cellAt(3, 25, 2, CELLS.large, 5)).toBe(4);
    expect(cellAt(14, 25, 2, CELLS.large, 5)).toBeUndefined();
  });
});
