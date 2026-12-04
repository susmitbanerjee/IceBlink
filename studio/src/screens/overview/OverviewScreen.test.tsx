import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/ApiError";
import { FixtureApi } from "../../api/FixtureApi";
import { overviewDay } from "../../fixtures/fixtures.gen";
import { renderScreen } from "../../test/renderScreen";
import { OverviewScreen } from "./OverviewScreen";

function setVisibility(state: "hidden" | "visible") {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
  document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
}

afterEach(() => {
  Reflect.deleteProperty(document, "visibilityState");
  vi.useRealTimers();
});

describe("OverviewScreen", () => {
  it("names the instance and says how fresh the numbers are", async () => {
    renderScreen(<OverviewScreen />);
    expect(screen.getByRole("heading", { level: 1, name: "Overview" })).toBeInTheDocument();
    expect(
      await screen.findByText(/acme-prod on ib-01 · read-only · AWS Glue in ap-south-1 · up 7 min/),
    ).toBeInTheDocument();
    expect(screen.getByText("updated just now")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "New query" })).toHaveAttribute("href", "/sql");
  });

  it("shows queries a minute, latency, bytes read and metadata cache hits", async () => {
    renderScreen(<OverviewScreen />);
    const strip = await screen.findByLabelText("Last 24 hours");
    expect(strip).toHaveTextContent(/Queries a minute\s*4\.2\s*5,995 in 24 h\s*\+12%/);
    expect(strip).toHaveTextContent(/P95 latency\s*1\.9 s\s*p50 1\.1 s/);
    expect(strip).toHaveTextContent(/Read from storage\s*2\.4 GB\s*0 bytes copied/);
    expect(strip).toHaveTextContent(/Metadata cache hits\s*97\.8%\s*In memory; the disk cache/);
  });

  it("lists each table's snapshot, commit time and lag in words", async () => {
    renderScreen(<OverviewScreen />);
    const table = await screen.findByRole("table", { name: "Fresh tables" });
    const [orders] = within(table).getAllByRole("row").slice(1);
    expect(orders).toHaveTextContent(/sales\.orders\s*8841\s*13:58:44\s*Current 7 s/);
  });

  it.each([
    [120, "Behind 2 min"],
    [900, "Stale 15 min"],
  ])("tags a lag of %s s as %s", async (lagSeconds, text) => {
    const api = new FixtureApi();
    const [first] = overviewDay.freshTables;
    if (first === undefined) throw new Error("the overview fixture has no tables");
    api.overview = () =>
      Promise.resolve({ ...overviewDay, freshTables: [{ ...first, lagSeconds }] });
    renderScreen(<OverviewScreen />, "/", api);
    expect(await screen.findByText(text.split(" ")[0] ?? "")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Fresh tables" })).toHaveTextContent(text);
  });

  it("links each recent query to its detail on the Queries screen", async () => {
    renderScreen(<OverviewScreen />);
    const link = await screen.findByRole("link", {
      name: "14:09:12 Done bi-reader read 57 files of sales.orders in 1.03 s",
    });
    expect(link).toHaveAttribute("href", "/queries?query=q-20261118-141012-0057");
  });

  it("shows skeletons while it loads", () => {
    const api = new FixtureApi();
    api.overview = () => new Promise(() => {});
    renderScreen(<OverviewScreen />, "/", api);
    const loading = screen.getAllByRole("status").map((status) => status.textContent);
    expect(loading).toEqual([
      "Loading the overview",
      "Loading activity by client",
      "Loading fresh tables",
    ]);
  });

  it("says how to run a first query when there are none", async () => {
    const api = new FixtureApi();
    api.overview = () => Promise.resolve({ ...overviewDay, recentQueries: [] });
    renderScreen(<OverviewScreen />, "/", api);
    expect(await screen.findByText("No queries yet")).toBeInTheDocument();
    expect(await screen.findByText("psql -h 127.0.0.1 -U analyst iceblink")).toBeInTheDocument();
  });

  it("says what went wrong when it can't load, and tries again", async () => {
    const api = new FixtureApi();
    const overview = vi.fn(() =>
      Promise.reject(
        new ApiError(503, {
          code: "internal",
          message: "Iceblink is starting.",
          fix: "Try again in a moment.",
          requestId: "r-2",
        }),
      ),
    );
    api.overview = overview;
    renderScreen(<OverviewScreen />, "/", api);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Studio couldn't load the overview");
    expect(alert).toHaveTextContent("Iceblink is starting. Try again in a moment.");
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(overview).toHaveBeenCalledTimes(2));
  });

  it("refreshes every 10 s while the tab is visible, and pauses while it is hidden", async () => {
    vi.useFakeTimers();
    const api = new FixtureApi();
    const overview = vi.spyOn(api, "overview");
    renderScreen(<OverviewScreen />, "/", api);
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(overview).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(overview).toHaveBeenCalledTimes(2);

    await act(async () => setVisibility("hidden"));
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(overview).toHaveBeenCalledTimes(2);

    await act(async () => setVisibility("visible"));
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(overview).toHaveBeenCalledTimes(3);
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(overview).toHaveBeenCalledTimes(4);
  });
});
