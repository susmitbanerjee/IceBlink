import { useQuery } from "@tanstack/react-query";
import type { VersionState } from "../components/VersionLabel";
import { useApi } from "./ApiContext";

/** The running Iceblink version. It can't change while the page is open, so it's fetched once. */
export function useVersion(): VersionState {
  const api = useApi();
  const query = useQuery({
    queryKey: ["version"],
    queryFn: ({ signal }) => api.version(signal),
    staleTime: Number.POSITIVE_INFINITY,
  });
  switch (query.status) {
    case "pending":
      return { status: "loading" };
    case "error":
      return { status: "error" };
    case "success":
      return { status: "ready", version: query.data.version };
  }
}
