import { useQuery } from "@tanstack/react-query";
import { useApi } from "./ApiContext";
import { type Loadable, loadable } from "./loadable";
import type { ConnectInfo } from "./types.gen";

/** How each kind of client connects, from GET /connect. Fetched only when `enabled`. */
export function useConnect(enabled = true): Loadable<ConnectInfo> {
  const api = useApi();
  return loadable(
    useQuery({
      queryKey: ["connect"],
      queryFn: ({ signal }) => api.connect(signal),
      enabled,
      staleTime: Number.POSITIVE_INFINITY,
    }),
  );
}
