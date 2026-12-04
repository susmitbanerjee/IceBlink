import type { ReactNode } from "react";
import { Link } from "wouter";
import type { QuerySummary } from "../../api/types.gen";
import { ClientLabel } from "../../components/ClientLabel";
import { type DataColumn, DataTable, stretchedLink } from "../../components/DataTable";
import type { DataRow } from "../../components/dataTableSort";
import { QueryStatusTag } from "../../components/QueryStatusTag";
import { CLIENT_LABELS, STATUS_LABELS, tablesText } from "../../components/queryLabels";
import { formatClock, formatDuration, formatFull } from "../../components/viz/format";
import styles from "./QueryTable.module.css";

/** The rows in view: twelve, then the table scrolls. */
const HEIGHT = 12 * 46 + 38;

/** The ID of a query's row link, to return focus to it when its detail closes. */
export function queryLinkId(id: string): string {
  return `query-link-${id}`;
}

interface QueryTableProps {
  readonly queries: readonly QuerySummary[];
  readonly selected: string | null;
  /** The URL that opens a query in the side panel. */
  readonly href: (id: string) => string;
  /** Called as a row's link is followed, before the URL changes. */
  readonly onOpen: () => void;
}

/**
 * The query list, newest first and virtualised. Each row is a link to its detail: Tab reaches
 * it on the start time, and a click anywhere on the row follows it.
 */
export function QueryTable({ queries, selected, href, onOpen }: QueryTableProps) {
  const byId = new Map(queries.map((query) => [query.id, query]));
  const draw = (paint: (query: QuerySummary) => ReactNode) => (row: DataRow) => {
    const query = byId.get(row.id ?? "");
    return query === undefined ? null : paint(query);
  };
  const columns: DataColumn[] = [
    {
      key: "status",
      label: "Status",
      width: "112px",
      render: draw((query) => <QueryStatusTag status={query.status} />),
    },
    {
      key: "started",
      label: "Started",
      mono: true,
      width: "96px",
      render: draw((query) => (
        <Link
          id={queryLinkId(query.id)}
          href={href(query.id)}
          className={stretchedLink}
          onClick={onOpen}
          aria-label={`Query by ${query.principal} at ${formatClock(query.startedAt)}`}
        >
          <time dateTime={query.startedAt} title={formatFull(query.startedAt)}>
            {formatClock(query.startedAt)}
          </time>
        </Link>
      )),
    },
    { key: "principal", label: "Principal", mono: true },
    {
      key: "client",
      label: "Client",
      render: draw((query) => <ClientLabel client={query.client} />),
    },
    { key: "table", label: "Table", mono: true },
    { key: "files", label: "Files", numeric: true, width: "68px" },
    {
      key: "time",
      label: "Time",
      numeric: true,
      width: "84px",
      render: draw((query) => formatDuration(query.elapsedMs)),
    },
  ];
  const rows = queries.map((query) => ({
    id: query.id,
    status: STATUS_LABELS[query.status][0],
    started: query.startedAt,
    principal: query.principal,
    client: CLIENT_LABELS[query.client],
    table: tablesText(query),
    files: String(query.filesRead),
    time: String(query.elapsedMs),
  }));
  return (
    <div className={styles.frame}>
      <DataTable
        label="Queries, newest first"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id ?? ""}
        height={HEIGHT}
        {...(selected === null ? {} : { selectedKey: selected })}
      />
    </div>
  );
}
