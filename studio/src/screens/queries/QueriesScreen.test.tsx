import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApiError } from "../../api/ApiError";
import { FixtureApi } from "../../api/FixtureApi";
import { renderScreen } from "../../test/renderScreen";
import { QueriesScreen } from "./QueriesScreen";

const REVENUE = "q-20261118-141012-0057";

function emptyApi(): FixtureApi {
  const api = new FixtureApi();
  api.queries = () =>
    Promise.resolve({ queries: [], nextCursor: null, ownOnly: false, principals: [], tables: [] });
  return api;
}

async function rows() {
  const table = await screen.findByRole("table", { name: "Queries, newest first" });
  return within(table).getAllByRole("row").slice(1);
}

describe("QueriesScreen", () => {
  it("lists the last hour's queries, newest first, each a link to its detail", async () => {
    renderScreen(<QueriesScreen />, "/queries");
    const [first] = await rows();
    expect(first).toHaveTextContent(/Running.*14:09:44.*bi-reader.*BI tool.*sales\.orders/);
    expect(screen.getByRole("status", { name: "" })).toHaveTextContent("37 rows");
    expect(screen.getByRole("link", { name: "Query by bi-reader at 14:09:12" })).toHaveAttribute(
      "href",
      `/queries?query=${REVENUE}`,
    );
  });

  it("puts each filter in the URL, and a reload brings them back", async () => {
    const first = renderScreen(<QueriesScreen />, "/queries");
    await rows();
    fireEvent.change(screen.getByRole("combobox", { name: "Client" }), { target: { value: "bi" } });
    await waitFor(() => expect(first.current()).toBe("/queries?client=bi"));
    fireEvent.change(screen.getByRole("combobox", { name: "Duration" }), {
      target: { value: "1000" },
    });
    await waitFor(() => expect(first.current()).toBe("/queries?client=bi&min=1000"));
    first.unmount();

    renderScreen(<QueriesScreen />, "/queries?client=bi&min=1000");
    expect(screen.getByRole("combobox", { name: "Client" })).toHaveValue("bi");
    expect(screen.getByRole("combobox", { name: "Duration" })).toHaveValue("1000");
    for (const row of await rows()) {
      expect(row).toHaveTextContent("BI tool");
    }
  });

  it("searches as you type, replacing the history entry rather than adding one per key", async () => {
    const view = renderScreen(<QueriesScreen />, "/queries");
    await rows();
    fireEvent.change(screen.getByRole("searchbox", { name: "Filter by SQL, table or principal" }), {
      target: { value: "t.minutes" },
    });
    await waitFor(() => expect(view.current()).toBe("/queries?q=t.minutes"));
    expect(view.location.history).toEqual(["/queries?q=t.minutes"]);
    for (const row of await rows()) {
      expect(row).toHaveTextContent("Failed");
    }
  });

  it("opens a query's detail from its row and closes it with Escape, returning focus", async () => {
    const view = renderScreen(<QueriesScreen />, "/queries");
    const link = await screen.findByRole("link", { name: "Query by bi-reader at 14:09:12" });
    link.focus();
    fireEvent.click(link);
    const heading = await screen.findByRole("heading", { level: 2, name: "Query at 14:09:12" });
    expect(heading).toHaveFocus();
    expect(view.current()).toBe(`/queries?query=${REVENUE}`);
    const panel = screen.getByRole("complementary", { name: "Query at 14:09:12" });
    expect(within(panel).getByText("bi-reader via BI tool · Metabase")).toBeInTheDocument();
    expect(await within(panel).findByRole("img", { name: /57 of 1,204 files read/ })).toBeVisible();

    fireEvent.keyDown(heading, { key: "Escape" });
    await waitFor(() => expect(view.current()).toBe("/queries"));
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Query by bi-reader at 14:09:12" })).toHaveFocus();
  });

  it("says why a query failed, with its SQLSTATE", async () => {
    renderScreen(<QueriesScreen />, "/queries?query=q-20261118-140530-0005");
    expect(await screen.findByText("column t.minutes does not exist")).toBeInTheDocument();
    expect(screen.getByText("SQLSTATE 42703")).toBeInTheDocument();
  });

  it("says when a query can't be opened", async () => {
    renderScreen(<QueriesScreen />, "/queries?query=nope");
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Studio couldn't open this query");
    expect(alert).toHaveTextContent("There is no query nope, or it isn't yours.");
  });

  it("loads older queries a page of 50 at a time", async () => {
    renderScreen(<QueriesScreen />, "/queries?range=24h");
    await rows();
    expect(screen.getByText("50 rows")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show older queries" }));
    expect(await screen.findByText("100 rows")).toBeInTheDocument();
  });

  it("shows only the caller's queries to a non-admin, and says so", async () => {
    const api = new FixtureApi();
    const all = api.queries;
    api.queries = (filters) => all(filters).then((list) => ({ ...list, ownOnly: true }));
    renderScreen(<QueriesScreen />, "/queries", api);
    expect(await screen.findByText("Showing your queries")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Principal" })).not.toBeInTheDocument();
  });

  it("shows a skeleton while the queries load", () => {
    const api = new FixtureApi();
    api.queries = () => new Promise(() => {});
    renderScreen(<QueriesScreen />, "/queries", api);
    expect(screen.getByRole("status")).toHaveTextContent("Loading queries");
  });

  it("says how to run a first query when there are none, with the psql command", async () => {
    renderScreen(<QueriesScreen />, "/queries?range=7d", emptyApi());
    expect(await screen.findByText("No queries yet")).toBeInTheDocument();
    expect(screen.getByText("Connect with psql to run one.")).toBeInTheDocument();
    expect(await screen.findByText("psql -h 127.0.0.1 -U analyst iceblink")).toBeInTheDocument();
  });

  it("names the range when it holds none, and offers to clear filters that match none", async () => {
    const view = renderScreen(<QueriesScreen />, "/queries?status=cancelled", emptyApi());
    expect(await screen.findByText("No queries match these filters")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(view.current()).toBe("/queries"));
    expect(await screen.findByText("No queries in the last hour")).toBeInTheDocument();
  });

  it("says what went wrong when the list can't load, and tries again", async () => {
    const api = new FixtureApi();
    let calls = 0;
    api.queries = () => {
      calls += 1;
      return Promise.reject(
        new ApiError(500, {
          code: "internal",
          message: "Iceblink couldn't read iceblink.queries.",
          fix: "Try again in a moment.",
          requestId: "r-1",
        }),
      );
    };
    renderScreen(<QueriesScreen />, "/queries", api);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Studio couldn't load the queries");
    expect(alert).toHaveTextContent(
      "Iceblink couldn't read iceblink.queries. Try again in a moment.",
    );
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(calls).toBe(2));
  });
});
