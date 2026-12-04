import type { FilesResponse } from "../../api/types.gen";

/** Files under this size count as small: the compaction threshold the boards use. */
export const SMALL_FILE_BYTES = 32 * 1024 * 1024;

/** One cell's size, the gap between cells and the corner radius, in pixels. */
export interface CellGeometry {
  readonly size: number;
  readonly gap: number;
  readonly radius: number;
}

/** "small" for the query views (4px squares), "large" for the table's file layout (9px). */
export const CELLS: Readonly<Record<"small" | "large", CellGeometry>> = {
  small: { size: 4, gap: 1.5, radius: 1 },
  large: { size: 9, gap: 2, radius: 1.5 },
};

/** Upper bounds of the five size steps; the last step has none. */
export const SIZE_STEPS = [
  SMALL_FILE_BYTES,
  64 * 1024 * 1024,
  128 * 1024 * 1024,
  256 * 1024 * 1024,
] as const;

/** File indexes in drawing order: by partition, then by position in the response. */
export function fileOrder(files: FilesResponse): number[] {
  return files.sizeBytes
    .map((_, index) => index)
    .sort((a, b) => (files.partition[a] ?? 0) - (files.partition[b] ?? 0) || a - b);
}

/** How many cells fit across `width`, at least one. */
export function columnsFor(width: number, cell: CellGeometry): number {
  return Math.max(1, Math.floor((width + cell.gap) / (cell.size + cell.gap)));
}

/** Which of the five size steps `bytes` falls in, from 0 (small) to 4 (largest). */
export function sizeStep(bytes: number): number {
  const step = SIZE_STEPS.findIndex((bound) => bytes < bound);
  return step === -1 ? SIZE_STEPS.length : step;
}

/**
 * A rounded square as relative path commands after its move-to. Every cell shares it, so each
 * cell costs one "M x y" and not a dozen number conversions.
 */
function squareTail(size: number, radius: number): string {
  if (radius === 0) {
    return `h${size}v${size}h${-size}z`;
  }
  const side = size - 2 * radius;
  const corner = (dx: number, dy: number) => `a${radius} ${radius} 0 0 1 ${dx} ${dy}`;
  return `h${side}${corner(radius, radius)}v${side}${corner(-radius, radius)}h${-side}${corner(-radius, -radius)}v${-side}${corner(radius, -radius)}z`;
}

/**
 * One SVG path per class, every cell of that class as a rounded square in it. A few path
 * elements draw thousands of files far faster than a rect each.
 */
export function cellPaths(
  order: readonly number[],
  columns: number,
  cell: CellGeometry,
  classOf: (file: number) => number,
  classes: number,
): string[] {
  const parts: string[][] = Array.from({ length: classes }, () => []);
  const step = cell.size + cell.gap;
  const tail = squareTail(cell.size, cell.radius);
  order.forEach((file, position) => {
    const x = (position % columns) * step + cell.radius;
    const y = Math.floor(position / columns) * step;
    parts[classOf(file)]?.push(`M${x} ${y}${tail}`);
  });
  return parts.map((part) => part.join(""));
}

/** The outline, half a pixel inside, of every cell whose file `outlined` picks. */
export function outlinePath(
  order: readonly number[],
  columns: number,
  cell: CellGeometry,
  outlined: (file: number) => boolean,
): string {
  const step = cell.size + cell.gap;
  const radius = Math.max(cell.radius - 0.5, 0);
  const tail = squareTail(cell.size - 1, radius);
  const parts: string[] = [];
  order.forEach((file, position) => {
    if (outlined(file)) {
      parts.push(
        `M${(position % columns) * step + 0.5 + radius} ${Math.floor(position / columns) * step + 0.5}${tail}`,
      );
    }
  });
  return parts.join("");
}

/** The position in drawing order of the cell under (x, y), if any. */
export function cellAt(
  x: number,
  y: number,
  columns: number,
  cell: CellGeometry,
  count: number,
): number | undefined {
  const step = cell.size + cell.gap;
  const column = Math.floor(x / step);
  const row = Math.floor(y / step);
  const inside = x - column * step <= cell.size && y - row * step <= cell.size;
  const position = row * columns + column;
  return inside && column < columns && x >= 0 && y >= 0 && position < count ? position : undefined;
}
