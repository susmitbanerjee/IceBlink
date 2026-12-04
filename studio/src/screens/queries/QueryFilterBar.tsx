import { useEffect, useRef, useState } from "react";
import type { ClientKind, QueryStatus } from "../../api/types.gen";
import { type FilterOption, FilterSelect } from "../../components/FilterSelect";
import {
  CLIENT_KINDS,
  CLIENT_LABELS,
  QUERY_STATUSES,
  STATUS_LABELS,
} from "../../components/queryLabels";
import { Search } from "../../components/Search";
import { formatDuration } from "../../components/viz/format";
import styles from "./QueryFilterBar.module.css";
import type { QueriesView } from "./queriesView";

/** How long typing pauses before the search reaches the URL and the API. */
const SEARCH_PAUSE_MS = 300;
const MIN_TIMES = [100, 1000, 10_000, 60_000];

const clients: readonly FilterOption<ClientKind>[] = CLIENT_KINDS.map((value) => ({
  value,
  label: CLIENT_LABELS[value],
}));
const statuses: readonly FilterOption<QueryStatus>[] = QUERY_STATUSES.map((value) => ({
  value,
  label: STATUS_LABELS[value][0],
}));

/** The minimum-time choices, and the URL's own when it isn't one of them. */
function minOptions(current: number | null): FilterOption<string>[] {
  const all = current === null || MIN_TIMES.includes(current) ? MIN_TIMES : [...MIN_TIMES, current];
  return [...all]
    .sort((a, b) => a - b)
    .map((ms) => ({ value: String(ms), label: `Over ${formatDuration(ms)}` }));
}

/** Text choices, keeping the current one even when this page's choices lack it. */
function textOptions(values: readonly string[], current: string | null): FilterOption<string>[] {
  const all = current === null || values.includes(current) ? values : [current, ...values];
  return all.map((value) => ({ value, label: value }));
}

interface QueryFilterBarProps {
  readonly view: QueriesView;
  /** The principals and tables with queries in the range, for their menus. */
  readonly principals: readonly string[];
  readonly tables: readonly string[];
  /** False for a caller who sees only their own queries: one principal needs no menu. */
  readonly showPrincipal: boolean;
  /** Applies a change. Typing replaces the history entry, so Back skips each keystroke. */
  readonly onChange: (change: Partial<QueriesView>, options?: { replace: boolean }) => void;
}

/** The search field and the filter menus over the query list. */
export function QueryFilterBar(props: QueryFilterBarProps) {
  const { view, principals, tables, showPrincipal, onChange } = props;
  const [text, setText] = useState(view.search);
  const sent = useRef(view.search);
  useEffect(() => {
    if (view.search !== sent.current) {
      sent.current = view.search;
      setText(view.search);
    }
  }, [view.search]);
  useEffect(() => {
    if (text === sent.current) return undefined;
    const timer = setTimeout(() => {
      sent.current = text;
      onChange({ search: text }, { replace: true });
    }, SEARCH_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text, onChange]);
  return (
    <search className={styles.bar} aria-label="Filter queries">
      <div className={styles.search}>
        <Search
          label="Filter by SQL, table or principal"
          placeholder="Filter by SQL, table or principal"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      <FilterSelect
        label="Client"
        allLabel="All clients"
        options={clients}
        value={view.client}
        onChange={(client) => onChange({ client })}
      />
      <FilterSelect
        label="Status"
        allLabel="All statuses"
        options={statuses}
        value={view.status}
        onChange={(status) => onChange({ status })}
      />
      {showPrincipal ? (
        <FilterSelect
          label="Principal"
          allLabel="All principals"
          options={textOptions(principals, view.principal)}
          value={view.principal}
          onChange={(principal) => onChange({ principal })}
        />
      ) : null}
      <FilterSelect
        label="Table"
        allLabel="All tables"
        options={textOptions(tables, view.table)}
        value={view.table}
        onChange={(table) => onChange({ table })}
      />
      <FilterSelect
        label="Duration"
        allLabel="Any duration"
        options={minOptions(view.minMs)}
        value={view.minMs === null ? null : String(view.minMs)}
        onChange={(min) => onChange({ minMs: min === null ? null : Number(min) })}
      />
    </search>
  );
}
