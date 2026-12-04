import { useQuery } from "@tanstack/react-query";
import { useApi } from "./ApiContext";
import { type Loadable, loadable } from "./loadable";
import type { FilesResponse, QueryDetail } from "./types.gen";

/** A query's detail, with its first table's files for the file map when they could be read. */
export interface QueryDetailData {
  readonly detail: QueryDetail;
  readonly files: FilesResponse | undefined;
}

/**
 * GET /queries/{id}, then the files of the first table it read, so the receipt can show which
 * were read on a file map. Without those files the receipt shows a bar instead of the map.
 */
export function useQueryDetail(id: string): Loadable<QueryDetailData> {
  const api = useApi();
  const detail = useQuery({
    queryKey: ["query", id],
    queryFn: ({ signal }) => api.query(id, signal),
  });
  const [table] = detail.data?.receipt.tables ?? [];
  const name = table === undefined ? undefined : { namespace: table.namespace, table: table.table };
  const files = useQuery({
    queryKey: ["files", name?.namespace, name?.table],
    queryFn: ({ signal }) =>
      name === undefined ? Promise.reject(new Error("no table")) : api.files(name, signal),
    enabled: name !== undefined,
    retry: false,
    staleTime: 60_000,
  });
  const state = loadable(detail);
  if (state.status !== "ready") {
    return state;
  }
  if (name !== undefined && files.status === "pending") {
    return { status: "loading" };
  }
  return { status: "ready", data: { detail: state.data, files: files.data } };
}
