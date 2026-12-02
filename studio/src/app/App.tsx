import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense, useState } from "react";
import { Route, Router, Switch } from "wouter";
import { StudioLayout } from "./StudioLayout";

/** Where Studio is served, without the trailing slash: "/studio". */
const STUDIO_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/**
 * The component gallery, in dev builds only. A release build replaces import.meta.env.DEV with
 * false, so this import is dead code and no gallery file reaches dist (scripts/check-dist.mjs).
 */
const Gallery = import.meta.env.DEV
  ? lazy(() => import("../dev/Gallery").then((module) => ({ default: module.Gallery })))
  : undefined;

/** Studio: server state through TanStack Query, routes under /studio. */
export function App() {
  const [queryClient] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <Router base={STUDIO_BASE}>
        <Switch>
          {Gallery === undefined ? null : (
            <Route path="/dev/gallery">
              <Suspense fallback={null}>
                <Gallery />
              </Suspense>
            </Route>
          )}
          <Route>
            <StudioLayout />
          </Route>
        </Switch>
      </Router>
    </QueryClientProvider>
  );
}
