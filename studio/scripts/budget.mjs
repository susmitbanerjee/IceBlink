// Checks the built index.html: the JavaScript it loads at start must be 200 KB gzip or less
// (AGENTS.md, Studio performance budgets), and it must carry no inline script or style, which
// Studio's Content-Security-Policy would block. Prints what it measured.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const BUDGET_BYTES = 200 * 1000;
const BASE = "/studio/";
const DIST = new URL("../dist/", import.meta.url);

const html = readFileSync(new URL("index.html", DIST), "utf8");
const problems = [];

for (const [, attributes, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
  if (!/\bsrc=/.test(attributes) || body.trim() !== "") {
    problems.push("index.html has an inline <script>");
  }
}
if (/<style\b/.test(html) || /\sstyle=/.test(html)) {
  problems.push("index.html has an inline style");
}

/** Every script index.html loads at start: entry scripts and module preloads. */
const initial = [];
for (const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/g)) {
  const isScript = tag.startsWith("<script") && /\btype="module"/.test(tag);
  const isPreload = tag.startsWith("<link") && /\brel="modulepreload"/.test(tag);
  const url = /\b(?:src|href)="([^"]+)"/.exec(tag)?.[1];
  if ((isScript || isPreload) && url !== undefined) {
    initial.push(url);
  }
}
if (initial.length === 0) {
  problems.push("index.html loads no module script, so the budget can't be measured");
}

let total = 0;
for (const url of initial) {
  if (!url.startsWith(BASE)) {
    problems.push(`${url} is outside ${BASE}`);
    continue;
  }
  const bytes = gzipSync(readFileSync(new URL(url.slice(BASE.length), DIST)), { level: 9 }).length;
  total += bytes;
  console.log(`budget: ${url}  ${(bytes / 1000).toFixed(1)} KB gzip`);
}
console.log(
  `budget: initial JavaScript ${(total / 1000).toFixed(1)} KB gzip of ${BUDGET_BYTES / 1000} KB`,
);
if (total > BUDGET_BYTES) {
  problems.push(`initial JavaScript is ${total - BUDGET_BYTES} bytes over budget`);
}

if (problems.length > 0) {
  for (const problem of problems) {
    console.error(`budget: ${problem}`);
  }
  process.exit(1);
}
