import type { ClientKind, QueryRange, QueryStatus } from "../../api/types.gen";
import type { QueryListFilters } from "../../api/useQueryList";
import { CLIENT_KINDS, QUERY_STATUSES } from "../../components/queryLabels";

/** The time ranges, in the order the board's segmented control shows them. */
export const RANGES: readonly { readonly value: QueryRange; readonly label: string }[] = [
  { value: "15m", label: "15 min" },
  { value: "1h", label: "1 hour" },
  { value: "24h", label: "24 hours" },
  { value: "7d", label: "7 days" },
];

/** The range a URL without one shows, as the board does. */
export const DEFAULT_RANGE: QueryRange = "1h";

/** Everything the Queries screen shows, as its URL holds it, so links and history keep it. */
export interface QueriesView {
  readonly range: QueryRange;
  readonly client: ClientKind | null;
  readonly status: QueryStatus | null;
  readonly principal: string | null;
  /** `namespace.table`. */
  readonly table: string | null;
  readonly minMs: number | null;
  /** Text the fingerprint or principal contains; empty for none. */
  readonly search: string;
  /** The ID of the query open in the side panel. */
  readonly selected: string | null;
}

function oneOf<T extends string>(values: readonly T[], value: string | null): T | null {
  return values.find((candidate) => candidate === value) ?? null;
}

/** The view a query string asks for. Unknown or malformed values are left out, never an error. */
export function parseView(params: URLSearchParams): QueriesView {
  const min = Number(params.get("min"));
  return {
    range:
      oneOf(
        RANGES.map((range) => range.value),
        params.get("range"),
      ) ?? DEFAULT_RANGE,
    client: oneOf(CLIENT_KINDS, params.get("client")),
    status: oneOf(QUERY_STATUSES, params.get("status")),
    principal: params.get("principal") || null,
    table: params.get("table") || null,
    minMs: Number.isSafeInteger(min) && min > 0 ? min : null,
    search: params.get("q") ?? "",
    selected: params.get("query") || null,
  };
}

/** A view's query string. Defaults and unset filters are left out, so URLs stay short. */
export function viewSearch(view: QueriesView): string {
  const params = new URLSearchParams();
  const entries: readonly (readonly [string, string | null])[] = [
    ["range", view.range === DEFAULT_RANGE ? null : view.range],
    ["client", view.client],
    ["status", view.status],
    ["principal", view.principal],
    ["table", view.table],
    ["min", view.minMs === null ? null : String(view.minMs)],
    ["q", view.search === "" ? null : view.search],
    ["query", view.selected],
  ];
  for (const [key, value] of entries) {
    if (value !== null) {
      params.set(key, value);
    }
  }
  return params.toString();
}

/** The filters GET /queries takes for a view. */
export function viewFilters(view: QueriesView): QueryListFilters {
  return {
    range: view.range,
    client: view.client,
    status: view.status,
    principal: view.principal,
    table: view.table,
    minMs: view.minMs,
    search: view.search === "" ? null : view.search,
  };
}

/** Whether a filter beyond the time range narrows the list. */
export function isFiltered(view: QueriesView): boolean {
  return (
    view.client !== null ||
    view.status !== null ||
    view.principal !== null ||
    view.table !== null ||
    view.minMs !== null ||
    view.search !== ""
  );
}
