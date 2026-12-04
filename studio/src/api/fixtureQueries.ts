import * as fixture from "../fixtures/fixtures.gen";
import type {
  ClientKind,
  QueryDetail,
  QueryFilters,
  QueryList,
  QueryRange,
  QuerySummary,
} from "./types.gen";

/** The fixtures' "now": the boards' story happens at 14:10:12 IST on 18 November 2026. */
export const FIXTURE_NOW = Date.parse("2026-11-18T14:10:12+05:30");

/** Queries a page of GET /queries holds, as iceblink pages them. */
export const QUERY_PAGE = 50;

const RANGE_MS: Readonly<Record<QueryRange, number>> = {
  "15m": 15 * 60_000,
  "1h": 60 * 60_000,
  "24h": 24 * 60 * 60_000,
  "7d": 7 * 24 * 60 * 60_000,
};

/** What each kind of client sends as `application_name` in the fixtures. */
const APPLICATIONS: Readonly<Record<ClientKind, string>> = {
  psql: "psql",
  bi: "Metabase",
  agents: "iceblink-mcp",
  slack: "iceblink-slack",
  studio: "Iceblink Studio",
};

const DETAILS: readonly QueryDetail[] = [fixture.revenueQuery, ...fixture.queryDetails];

function tableNames(query: QuerySummary): string[] {
  return query.tables.map((table) => `${table.namespace}.${table.table}`);
}

function matches(query: QuerySummary, filters: Partial<QueryFilters>): boolean {
  const search = filters.search?.toLowerCase() ?? "";
  return (
    (filters.status == null || query.status === filters.status) &&
    (filters.client == null || query.client === filters.client) &&
    (filters.principal == null || query.principal === filters.principal) &&
    (filters.table == null || tableNames(query).includes(filters.table)) &&
    (filters.minMs == null || query.elapsedMs >= filters.minMs) &&
    (query.fingerprint.toLowerCase().includes(search) ||
      query.principal.toLowerCase().includes(search))
  );
}

/** GET /queries from the fixtures, filtered and paged as iceblink does. Dev and tests only. */
export function listQueries(filters: Partial<QueryFilters>): QueryList {
  const range = filters.range;
  const inRange = fixture.queries.queries.filter(
    (query) => range == null || Date.parse(query.startedAt) >= FIXTURE_NOW - RANGE_MS[range],
  );
  const matching = inRange.filter((query) => matches(query, filters));
  const start = Number(filters.cursor ?? 0) || 0;
  const end = start + QUERY_PAGE;
  return {
    queries: matching.slice(start, end),
    nextCursor: end < matching.length ? String(end) : null,
    ownOnly: fixture.queries.ownOnly,
    principals: [...new Set(inRange.map((query) => query.principal))].sort(),
    tables: [...new Set(inRange.flatMap(tableNames))].sort(),
  };
}

/**
 * GET /queries/{id} from the fixtures. Each kind of query has one detail fixture; every other
 * query of that kind gets it told again with its own times, rows, files and client.
 */
export function queryDetail(id: string): QueryDetail | undefined {
  const query = fixture.queries.queries.find((candidate) => candidate.id === id);
  const detail = DETAILS.find((candidate) => candidate.query.fingerprint === query?.fingerprint);
  if (query === undefined || detail === undefined) {
    return undefined;
  }
  return detail.query.id === id ? detail : retold(detail, query);
}

function retold(detail: QueryDetail, query: QuerySummary): QueryDetail {
  const { receipt } = detail;
  const scale = query.elapsedMs / Math.max(receipt.elapsedMs, 1);
  return {
    ...detail,
    query,
    applicationName: APPLICATIONS[query.client],
    error: query.status === "ok" || query.status === "running" ? null : detail.error,
    receipt: {
      ...receipt,
      tables: receipt.tables.map((table) => ({
        ...table,
        filesRead: query.filesRead,
        bytesRead: query.bytesRead,
        fileIndexes: table.fileIndexes.slice(0, query.filesRead),
      })),
      bytesRead: query.bytesRead,
      rows: query.rows,
      elapsedMs: query.elapsedMs,
      timing: {
        planningMs: receipt.timing.planningMs * scale,
        metadataMs: receipt.timing.metadataMs * scale,
        scanMs: receipt.timing.scanMs * scale,
        executionMs: receipt.timing.executionMs * scale,
      },
    },
  };
}
