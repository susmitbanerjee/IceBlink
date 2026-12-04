import type { ClientKind, QueryStatus, QuerySummary } from "../api/types.gen";
import type { TagTone } from "./Tag";

/** Each kind of client in words, as the Queries board names them. */
export const CLIENT_LABELS: Readonly<Record<ClientKind, string>> = {
  psql: "psql",
  bi: "BI tool",
  agents: "MCP agent",
  slack: "Slack",
  studio: "Studio",
};

/** Every kind of client, in the order filters list them. */
export const CLIENT_KINDS: readonly ClientKind[] = ["psql", "bi", "agents", "slack", "studio"];

/** Every status, in the order filters list them. */
export const QUERY_STATUSES: readonly QueryStatus[] = [
  "running",
  "ok",
  "failed",
  "cancelled",
  "timeout",
  "refused",
];

/** Each status in words, and its tag's tone. */
export const STATUS_LABELS: Readonly<Record<QueryStatus, readonly [string, TagTone]>> = {
  running: ["Running", "accent"],
  ok: ["Done", "ok"],
  failed: ["Failed", "err"],
  cancelled: ["Cancelled", "neutral"],
  timeout: ["Timed out", "err"],
  refused: ["Refused", "warn"],
};

/** The tables a query read, such as `sales.orders` or `sales.orders and 1 more`. */
export function tablesText(query: Pick<QuerySummary, "tables">): string {
  const [first, ...rest] = query.tables;
  if (first === undefined) {
    return "no table";
  }
  const name = `${first.namespace}.${first.table}`;
  return rest.length === 0 ? name : `${name} and ${rest.length} more`;
}
