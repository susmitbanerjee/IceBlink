import type { UseQueryResult } from "@tanstack/react-query";
import { ApiError } from "./ApiError";

/** Server state as a screen shows it: loading, failed with words for a person, or ready. */
export type Loadable<T> =
  | { readonly status: "loading" }
  | { readonly status: "error"; readonly detail: string; readonly retry: () => void }
  | { readonly status: "ready"; readonly data: T };

/** What went wrong and what to do next, whatever the request failed with. */
export function errorDetail(error: unknown): string {
  return error instanceof ApiError
    ? `${error.message} ${error.fix}`.trim()
    : "Studio couldn't reach iceblink. Check that it's running, then try again.";
}

/**
 * A TanStack query as a Loadable. Data already shown stays shown when a later refresh fails: the
 * screen keeps saying how old it is rather than blanking.
 */
export function loadable<T>(query: UseQueryResult<T>): Loadable<T> {
  if (query.data !== undefined) {
    return { status: "ready", data: query.data };
  }
  if (query.status === "error") {
    return { status: "error", detail: errorDetail(query.error), retry: () => void query.refetch() };
  }
  return { status: "loading" };
}
