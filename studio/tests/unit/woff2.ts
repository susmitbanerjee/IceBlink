import { brotliDecompressSync } from "node:zlib";

/**
 * Reads which characters a WOFF2 font maps to glyphs, from its cmap table. Only what the font
 * test needs: the table directory, the Brotli stream, and cmap formats 4 and 12.
 * https://www.w3.org/TR/WOFF2/ and https://learn.microsoft.com/typography/opentype/spec/cmap
 */

/** WOFF2's known-table tags, by index; only the positions of cmap, glyf and loca matter here. */
const KNOWN_TAGS = [
  "cmap",
  "head",
  "hhea",
  "hmtx",
  "maxp",
  "name",
  "OS/2",
  "post",
  "cvt ",
  "fpgm",
  "glyf",
  "loca",
];

interface Table {
  readonly tag: string;
  readonly length: number;
}

function base128(bytes: Buffer, at: { offset: number }): number {
  let value = 0;
  for (let i = 0; i < 5; i += 1) {
    const byte = bytes.readUInt8(at.offset);
    at.offset += 1;
    value = value * 128 + (byte & 0x7f);
    if ((byte & 0x80) === 0) return value;
  }
  throw new Error("a UIntBase128 longer than five bytes");
}

function directory(font: Buffer): { tables: Table[]; dataOffset: number; compressed: number } {
  if (font.toString("latin1", 0, 4) !== "wOF2") throw new Error("not a WOFF2 file");
  const count = font.readUInt16BE(12);
  const compressed = font.readUInt32BE(20);
  const at = { offset: 48 };
  const tables: Table[] = [];
  for (let i = 0; i < count; i += 1) {
    const flags = font.readUInt8(at.offset);
    at.offset += 1;
    let tag = KNOWN_TAGS[flags & 0x3f] ?? `#${flags & 0x3f}`;
    if ((flags & 0x3f) === 0x3f) {
      tag = font.toString("latin1", at.offset, at.offset + 4);
      at.offset += 4;
    }
    const original = base128(font, at);
    const version = flags >> 6;
    const transformed = tag === "glyf" || tag === "loca" ? version === 0 : version !== 0;
    tables.push({ tag, length: transformed ? base128(font, at) : original });
  }
  return { tables, dataOffset: at.offset, compressed };
}

function cmapTable(font: Buffer): Buffer {
  const { tables, dataOffset, compressed } = directory(font);
  const stream = brotliDecompressSync(font.subarray(dataOffset, dataOffset + compressed));
  let offset = 0;
  for (const table of tables) {
    if (table.tag === "cmap") return stream.subarray(offset, offset + table.length);
    offset += table.length;
  }
  throw new Error("no cmap table");
}

function format4(table: Buffer, start: number, into: Set<number>) {
  const segments = table.readUInt16BE(start + 6) / 2;
  const ends = start + 14;
  const starts = ends + 2 * segments + 2;
  const deltas = starts + 2 * segments;
  const ranges = deltas + 2 * segments;
  for (let s = 0; s < segments; s += 1) {
    const end = table.readUInt16BE(ends + 2 * s);
    const first = table.readUInt16BE(starts + 2 * s);
    const delta = table.readInt16BE(deltas + 2 * s);
    const rangeOffset = table.readUInt16BE(ranges + 2 * s);
    for (let code = first; code <= end && code !== 0xffff; code += 1) {
      const glyph =
        rangeOffset === 0
          ? (code + delta) & 0xffff
          : table.readUInt16BE(ranges + 2 * s + rangeOffset + 2 * (code - first));
      if (glyph !== 0) into.add(code);
    }
  }
}

function format12(table: Buffer, start: number, into: Set<number>) {
  const groups = table.readUInt32BE(start + 12);
  for (let g = 0; g < groups; g += 1) {
    const at = start + 16 + 12 * g;
    for (let code = table.readUInt32BE(at); code <= table.readUInt32BE(at + 4); code += 1) {
      into.add(code);
    }
  }
}

/** Every code point the font maps to a real glyph. */
export function mappedCodePoints(font: Buffer): Set<number> {
  const table = cmapTable(font);
  const points = new Set<number>();
  const count = table.readUInt16BE(2);
  for (let i = 0; i < count; i += 1) {
    const start = table.readUInt32BE(4 + 8 * i + 4);
    const format = table.readUInt16BE(start);
    if (format === 4) format4(table, start, points);
    if (format === 12) format12(table, start, points);
  }
  return points;
}
