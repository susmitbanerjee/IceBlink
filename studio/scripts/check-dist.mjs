// Checks studio/dist after a release build: no dev-only code (the component gallery) made it
// in, the fonts are the four latin and latin-ext files, and the OFL licences ship beside them.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
/** Text only the gallery and the API fixtures hold. Any of it in dist means dev code leaked. */
const DEV_ONLY = [
  "component gallery",
  "/dev/gallery",
  "data-gallery-section",
  "GallerySection",
  "Studio fixture data",
  "acme-prod",
];

const files = readdirSync(DIST, { recursive: true, encoding: "utf8" }).filter(
  (path) => !/\.(br|gz)$/.test(path),
);
const problems = [];

for (const path of files) {
  if (/gallery/i.test(path)) {
    problems.push(`${path} is a gallery file`);
  }
  if (!/\.(js|css|html)$/.test(path)) {
    continue;
  }
  const text = readFileSync(join(DIST, path), "utf8");
  for (const marker of DEV_ONLY) {
    if (text.includes(marker)) {
      problems.push(`${path} contains dev-only text ${JSON.stringify(marker)}`);
    }
  }
}

const fonts = files
  .filter((path) => path.endsWith(".woff2"))
  .map((path) => path.replace(/-[\w-]{8}\.woff2$/, ""));
const expected = [
  "geist-latin-ext-wght-normal",
  "geist-latin-wght-normal",
  "geist-mono-latin-ext-wght-normal",
  "geist-mono-latin-wght-normal",
];
if (
  JSON.stringify(fonts.map((path) => path.split(/[\\/]/).pop()).sort()) !== JSON.stringify(expected)
) {
  problems.push(`dist has fonts ${JSON.stringify(fonts)}, not the four latin and latin-ext files`);
}
for (const licence of ["licenses/Geist-OFL.txt", "licenses/GeistMono-OFL.txt"]) {
  if (!files.some((path) => path.replaceAll("\\", "/") === licence)) {
    problems.push(`dist lacks ${licence}`);
  }
}

if (problems.length > 0) {
  for (const problem of problems) {
    console.error(`check-dist: ${problem}`);
  }
  process.exit(1);
}
console.log(`check-dist: ${files.length} files, no dev-only code, 4 fonts, 2 licences`);
