import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useApi } from "./ApiContext";
import { errorDetail } from "./loadable";
import type { QueryFilters, QuerySummary } from "./types.gen";

/** GET /queries' filters, without the cursor, which this hook keeps. */
export type QueryListFilters = Omit<Partial<QueryFilters>, "cursor">;

/** The pages loaded so far, newest first, and whether older ones remain. */
export type QueryListState =
  | { readonly status: "loading" }
  | { readonly status: "error"; readonly detail: string; readonly retry: () => void }
  | {
      readonly status: "ready";
      readonly queries: readonly QuerySummary[];
      /** True for a caller who isn't an admin: the list holds only their own queries. */
      readonly ownOnly: boolean;
      readonly principals: readonly string[];
      readonly tables: readonly string[];
      readonly older: "none" | "available" | "loading";
      readonly loadOlder: () => void;
    };

/**
 * The queries matching `filters`, a page of 50 at a time. While new filters load, the previous
 * list stays on screen rather than flashing to a skeleton.
 */
export function useQueryList(filters: QueryListFilters): QueryListState {
  const api = useApi();
  const query = useInfiniteQuery({
    queryKey: ["queries", filters],
    queryFn: ({ pageParam, signal }) =>
      api.queries(pageParam === null ? filters : { ...filters, cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    placeholderData: keepPreviousData,
  });
  const [first] = query.data?.pages ?? [];
  if (query.data !== undefined && first !== undefined) {
    return {
      status: "ready",
      queries: query.data.pages.flatMap((page) => page.queries),
      ownOnly: first.ownOnly,
      principals: first.principals,
      tables: first.tables,
      older: query.isFetchingNextPage ? "loading" : query.hasNextPage ? "available" : "none",
      loadOlder: () => void query.fetchNextPage(),
    };
  }
  if (query.status === "error") {
    return { status: "error", detail: errorDetail(query.error), retry: () => void query.refetch() };
  }
  return { status: "loading" };
}
