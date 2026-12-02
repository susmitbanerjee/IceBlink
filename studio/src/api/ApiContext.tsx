import { createContext, type ReactNode, useContext } from "react";
import type { StudioApi } from "./StudioApi";

const ApiContext = createContext<StudioApi | null>(null);

/** Gives every hook below it the API: HttpApi in the app, FixtureApi in dev and tests. */
export function ApiProvider({
  api,
  children,
}: {
  readonly api: StudioApi;
  readonly children: ReactNode;
}) {
  return <ApiContext.Provider value={api}>{children}</ApiContext.Provider>;
}

/** The API, for hooks that fetch. Only hooks call it; components take data as props. */
export function useApi(): StudioApi {
  const api = useContext(ApiContext);
  if (api === null) {
    throw new Error("useApi needs an ApiProvider above it; main.tsx and the tests provide one.");
  }
  return api;
}
