import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VersionLabel } from "./VersionLabel";

describe("VersionLabel", () => {
  it("names what is loading while the version is on its way", () => {
    render(<VersionLabel state={{ status: "loading" }} />);
    expect(screen.getByText("Loading the Iceblink version")).toBeInTheDocument();
  });

  it("says the version is unavailable when the API fails", () => {
    render(<VersionLabel state={{ status: "error" }} />);
    expect(screen.getByText("Version unavailable")).toBeInTheDocument();
  });

  it("shows the running version once it arrives", () => {
    render(<VersionLabel state={{ status: "ready", version: "0.1.0" }} />);
    expect(screen.getByText("iceblink 0.1.0")).toBeInTheDocument();
  });
});
