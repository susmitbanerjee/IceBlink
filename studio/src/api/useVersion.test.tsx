import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { ApiProvider } from "./ApiContext";
import { ApiError } from "./ApiError";
import { FixtureApi } from "./FixtureApi";
import type { StudioApi } from "./StudioApi";
import { useVersion } from "./useVersion";

function wrapper(api: StudioApi) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <ApiProvider api={api}>{children}</ApiProvider>
    </QueryClientProvider>
  );
}

describe("useVersion", () => {
  it("is loading, then ready with the version", async () => {
    const { result } = renderHook(useVersion, { wrapper: wrapper(new FixtureApi()) });
    expect(result.current).toEqual({ status: "loading" });
    await waitFor(() => expect(result.current).toEqual({ status: "ready", version: "0.1.0" }));
  });

  it("reports an error when the API fails", async () => {
    const api = new FixtureApi();
    api.version = () =>
      Promise.reject(
        new ApiError(500, { code: "internal", message: "down", fix: "retry", requestId: "x" }),
      );
    const { result } = renderHook(useVersion, { wrapper: wrapper(api) });
    await waitFor(() => expect(result.current).toEqual({ status: "error" }));
  });
});
