import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FixtureApi } from "../api/FixtureApi";
import { renderScreen } from "../test/renderScreen";
import { NoQueriesYet } from "./NoQueriesYet";

describe("NoQueriesYet", () => {
  it("says how to run a first query, with the psql command from /connect", async () => {
    renderScreen(<NoQueriesYet title="No queries in the last hour" />);
    expect(screen.getByText("No queries in the last hour")).toBeInTheDocument();
    expect(screen.getByText("Connect with psql to run one.")).toBeInTheDocument();
    expect(await screen.findByText("psql -h 127.0.0.1 -U analyst iceblink")).toBeInTheDocument();
  });

  it("still says what to do when the connection details can't load", () => {
    const api = new FixtureApi();
    api.connect = () => Promise.reject(new Error("offline"));
    renderScreen(<NoQueriesYet />, "/", api);
    expect(screen.getByText("No queries yet")).toBeInTheDocument();
    expect(screen.getByText("Connect with psql to run one.")).toBeInTheDocument();
  });
});
