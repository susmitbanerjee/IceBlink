import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { ApiProvider } from "../api/ApiContext";
import { FixtureApi } from "../api/FixtureApi";
import type { StudioApi } from "../api/StudioApi";

/**
 * Renders a screen as Studio does: the API (the fixtures by default), TanStack Query without
 * retries, and a router at `path` whose history the test can read.
 */
export function renderScreen(ui: ReactNode, path = "/", api: StudioApi = new FixtureApi()) {
  const location = memoryLocation({ path, record: true });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <ApiProvider api={api}>
        <Router hook={location.hook} searchHook={location.searchHook}>
          {ui}
        </Router>
      </ApiProvider>
    </QueryClientProvider>,
  );
  /** Where the router is now, with its query string. */
  const current = () => location.history?.at(-1) ?? path;
  return { ...view, location, current, client };
}
