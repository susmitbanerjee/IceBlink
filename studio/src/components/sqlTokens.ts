/** What a piece of SQL is, for colouring. */
export type SqlTokenKind = "keyword" | "function" | "string" | "number" | "comment" | "plain";

/** A run of SQL text of one kind. */
export interface SqlToken {
  readonly kind: SqlTokenKind;
  readonly text: string;
}

const KEYWORDS = new Set(
  `select from where and or not as group by order having limit offset fetch join left right inner
  outer full cross on using with recursive union intersect except all distinct case when then else
  end in is null like ilike between interval asc desc nulls first last explain analyze verbose show
  set values true false over partition window filter exists cast lateral for system_time of version
  timestamp date time zone at row rows range preceding following unbounded current only`
    .split(/\s+/)
    .filter((word) => word !== ""),
);

/** Comments, strings, quoted names, numbers, words, then any single character. */
const PATTERN =
  /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^']|'')*'?)|("(?:[^"]|"")*"?)|(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\.\d+)|([A-Za-z_][A-Za-z0-9_$]*)|(\s+|.)/gy;

function kindOf(match: RegExpExecArray, rest: string): SqlTokenKind {
  if (match[1] !== undefined) return "comment";
  if (match[2] !== undefined) return "string";
  if (match[4] !== undefined) return "number";
  const word = match[5];
  if (word === undefined) return "plain";
  if (KEYWORDS.has(word.toLowerCase())) return "keyword";
  return /^\s*\(/.test(rest) ? "function" : "plain";
}

/** Splits SQL into coloured runs, line by line. Never fails: unknown text is plain. */
export function tokenizeSql(sql: string): SqlToken[][] {
  const lines: SqlToken[][] = [[]];
  PATTERN.lastIndex = 0;
  for (let match = PATTERN.exec(sql); match !== null; match = PATTERN.exec(sql)) {
    const kind = kindOf(match, sql.slice(PATTERN.lastIndex));
    match[0].split("\n").forEach((piece, index) => {
      if (index > 0) {
        lines.push([]);
      }
      if (piece !== "") {
        append(lines[lines.length - 1] ?? [], { kind, text: piece });
      }
    });
  }
  return lines;
}

/** Adds a token, merging it into the previous one when both are plain. */
function append(line: SqlToken[], token: SqlToken) {
  const last = line[line.length - 1];
  if (last !== undefined && last.kind === "plain" && token.kind === "plain") {
    line[line.length - 1] = { kind: "plain", text: last.text + token.text };
  } else {
    line.push(token);
  }
}
