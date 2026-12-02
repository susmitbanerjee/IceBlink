// Writes a brotli (.br) and a gzip (.gz) copy beside each text file in dist/, so iceblink can
// serve them precompressed without compressing at runtime. Uses only Node's own zlib.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

const DIST = new URL("../dist/", import.meta.url);
const TEXT = new Set([".html", ".js", ".css", ".svg", ".json", ".txt"]);

let count = 0;
for (const entry of readdirSync(DIST, { recursive: true, withFileTypes: true })) {
  const path = join(entry.parentPath, entry.name);
  if (!entry.isFile() || !TEXT.has(extname(entry.name))) {
    continue;
  }
  const body = readFileSync(path);
  writeFileSync(
    `${path}.br`,
    brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }),
  );
  writeFileSync(`${path}.gz`, gzipSync(body, { level: 9 }));
  count += 1;
}
console.log(`compress: wrote .br and .gz beside ${count} files in dist/`);
