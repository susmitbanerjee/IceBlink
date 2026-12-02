import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { ApiProvider } from "../api/ApiContext";
import { ApiError } from "../api/ApiError";
import { FixtureApi } from "../api/FixtureApi";
import { versionFixture } from "../fixtures/version";
import { StudioLayout } from "./StudioLayout";

function renderStudio(path: string, api = new FixtureApi()) {
  const { hook } = memoryLocation({ path, static: true });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ApiProvider api={api}>
        <Router hook={hook}>
          <StudioLayout />
        </Router>
      </ApiProvider>
    </QueryClientProvider>,
  );
}

function downApi(): FixtureApi {
  const api = new FixtureApi();
  api.version = () =>
    Promise.reject(
      new ApiError(503, { code: "internal", message: "down", fix: "", requestId: "" }),
    );
  return api;
}

describe("StudioLayout", () => {
  it("shows the screen for the current destination and marks its link", async () => {
    renderStudio("/catalog");
    const main = screen.getByRole("main");
    expect(within(main).getByRole("heading", { level: 1, name: "Catalog" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Catalog" })).toHaveAttribute("aria-current", "page");
    expect(await screen.findByText(`iceblink ${versionFixture.version}`)).toBeInTheDocument();
  });

  it("says when a path matches no destination", () => {
    renderStudio("/nowhere");
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
  });

  it("keeps working when the version can't be fetched", async () => {
    renderStudio("/", downApi());
    expect(await screen.findByText("Version unavailable")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Overview" })).toBeInTheDocument();
  });

  it("offers a skip link to the main content", () => {
    renderStudio("/");
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main");
  });
});
