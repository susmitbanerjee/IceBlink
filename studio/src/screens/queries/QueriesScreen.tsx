import { useCallback, useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "wouter";
import type { QueryRange } from "../../api/types.gen";
import { type QueryListState, useQueryList } from "../../api/useQueryList";
import { useDocumentTitle } from "../../app/useDocumentTitle";
import { Button } from "../../components/Button";
import { classNames } from "../../components/classNames";
import { EmptyState } from "../../components/EmptyState";
import { ErrorState } from "../../components/ErrorState";
import { PageHeader } from "../../components/PageHeader";
import { Segmented } from "../../components/Segmented";
import { Skeleton } from "../../components/Skeleton";
import { NoQueriesYet } from "../NoQueriesYet";
import styles from "./QueriesScreen.module.css";
import { DETAIL_HEADING_ID, QueryDetailPanel } from "./QueryDetailPanel";
import { QueryFilterBar } from "./QueryFilterBar";
import { QueryTable, queryLinkId } from "./QueryTable";
import {
  isFiltered,
  parseView,
  type QueriesView,
  RANGES,
  viewFilters,
  viewSearch,
} from "./queriesView";

const RANGE_WORDS: Readonly<Record<QueryRange, string>> = {
  "15m": "15 minutes",
  "1h": "hour",
  "24h": "24 hours",
  "7d": "7 days",
};

const NO_FILTERS: Partial<QueriesView> = {
  client: null,
  status: null,
  principal: null,
  table: null,
  minMs: null,
  search: "",
};

/**
 * Every query, newest first, with filters and the selected query in the URL, so Back, Forward,
 * reloads and shared links all keep them. A row opens its detail beside the list.
 */
export function QueriesScreen() {
  useDocumentTitle("Queries");
  const [params, setParams] = useSearchParams();
  const view = useMemo(() => parseView(params), [params]);
  const list = useQueryList(viewFilters(view));
  const focusPanel = useRef(false);
  const returnTo = useRef<string | null>(null);
  const change = useCallback(
    (next: Partial<QueriesView>, options?: { replace: boolean }) =>
      setParams(viewSearch({ ...view, ...next }), options),
    [view, setParams],
  );
  const close = useCallback(() => {
    returnTo.current = view.selected;
    change({ selected: null });
  }, [view.selected, change]);
  useEffect(() => {
    if (view.selected !== null && focusPanel.current) {
      focusPanel.current = false;
      document.getElementById(DETAIL_HEADING_ID)?.focus();
    }
    if (view.selected === null && returnTo.current !== null) {
      document.getElementById(queryLinkId(returnTo.current))?.focus();
      returnTo.current = null;
    }
  }, [view.selected]);
  const ready = list.status === "ready" ? list : undefined;
  return (
    <>
      <PageHeader
        title="Queries"
        lead="Every query from every client, with the snapshot, files and policy behind it."
        actions={
          <Segmented
            label="Time range"
            options={RANGES}
            value={view.range}
            onChange={(range) => change({ range })}
          />
        }
      />
      <div className={styles.body}>
        <QueryFilterBar
          view={view}
          principals={ready?.principals ?? []}
          tables={ready?.tables ?? []}
          showPrincipal={ready?.ownOnly !== true}
          onChange={change}
        />
        {ready?.ownOnly === true ? <p className={styles.own}>Showing your queries</p> : null}
        <div className={classNames(styles.split, view.selected !== null && styles.open)}>
          <section className={styles.list} aria-label="Query list">
            <ListBody
              list={list}
              view={view}
              href={(id) => `/queries?${viewSearch({ ...view, selected: id })}`}
              onOpen={() => {
                focusPanel.current = true;
              }}
              onClear={() => change(NO_FILTERS)}
            />
          </section>
          {view.selected === null ? null : <QueryDetailPanel id={view.selected} onClose={close} />}
        </div>
      </div>
    </>
  );
}

interface ListBodyProps {
  readonly list: QueryListState;
  readonly view: QueriesView;
  readonly href: (id: string) => string;
  readonly onOpen: () => void;
  readonly onClear: () => void;
}

function ListBody({ list, view, href, onOpen, onClear }: ListBodyProps) {
  switch (list.status) {
    case "loading":
      return <Skeleton label="Loading queries" shape="block" />;
    case "error":
      return (
        <ErrorState
          title="Studio couldn't load the queries"
          detail={list.detail}
          onRetry={list.retry}
        />
      );
    case "ready":
      if (list.queries.length > 0) {
        return (
          <>
            <QueryTable
              queries={list.queries}
              selected={view.selected}
              href={href}
              onOpen={onOpen}
            />
            {list.older === "none" ? null : (
              <div className={styles.more}>
                <Button size="small" onClick={list.loadOlder} disabled={list.older === "loading"}>
                  {list.older === "loading" ? "Loading older queries" : "Show older queries"}
                </Button>
              </div>
            )}
          </>
        );
      }
      if (isFiltered(view)) {
        return (
          <EmptyState
            title="No queries match these filters"
            action={
              <Button size="small" onClick={onClear}>
                Clear filters
              </Button>
            }
          >
            <p>Try a longer time range, or fewer filters.</p>
          </EmptyState>
        );
      }
      return view.range === "7d" ? (
        <NoQueriesYet />
      ) : (
        <NoQueriesYet title={`No queries in the last ${RANGE_WORDS[view.range]}`} />
      );
  }
}
