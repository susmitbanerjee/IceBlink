import { useQuery } from "@tanstack/react-query";
import { useApi } from "./ApiContext";
import { errorDetail } from "./loadable";
import type { OverviewResponse } from "./types.gen";

/** How often the Overview refreshes while its tab is visible. */
export const OVERVIEW_REFRESH_MS = 10_000;

/** The overview and how fresh it is: when it last arrived, and whether the last refresh failed. */
export type OverviewState =
  | { readonly status: "loading" }
  | { readonly status: "error"; readonly detail: string; readonly retry: () => void }
  | {
      readonly status: "ready";
      readonly overview: OverviewResponse;
      /** When this overview arrived, in milliseconds since the epoch. */
      readonly updatedAt: number;
      readonly refresh: "ok" | "failed";
    };

/**
 * The last 24 hours at a glance, refreshed every 10 s while the tab is visible. TanStack Query
 * skips an interval's fetch while document.visibilityState is "hidden", and fetches as soon as
 * the tab shows again if the data is older than one interval.
 */
export function useOverview(): OverviewState {
  const api = useApi();
  const query = useQuery({
    queryKey: ["overview", "24h"],
    queryFn: ({ signal }) => api.overview("24h", signal),
    refetchInterval: OVERVIEW_REFRESH_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: OVERVIEW_REFRESH_MS,
  });
  if (query.data !== undefined) {
    return {
      status: "ready",
      overview: query.data,
      updatedAt: query.dataUpdatedAt,
      refresh: query.isError ? "failed" : "ok",
    };
  }
  if (query.status === "error") {
    return { status: "error", detail: errorDetail(query.error), retry: () => void query.refetch() };
  }
  return { status: "loading" };
}
