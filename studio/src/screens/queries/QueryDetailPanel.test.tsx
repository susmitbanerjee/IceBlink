import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderScreen } from "../../test/renderScreen";
import { QueryDetailPanel } from "./QueryDetailPanel";

describe("QueryDetailPanel", () => {
  it("shows who ran a query, its SQL, and its receipt with a file map", async () => {
    renderScreen(<QueryDetailPanel id="q-20261118-141012-0057" onClose={() => {}} />);
    const panel = await screen.findByRole("complementary", { name: "Query at 14:09:12" });
    expect(within(panel).getByText("bi-reader via BI tool · Metabase")).toBeInTheDocument();
    expect(within(panel).getByText("Done")).toBeInTheDocument();
    expect(within(panel).getByText(/FROM/)).toBeInTheDocument();
    expect(await within(panel).findByRole("img", { name: /57 of 1,204 files read/ })).toBeVisible();
  });

  it("shows a receipt without a map when the table's files can't be read", async () => {
    renderScreen(<QueryDetailPanel id="q-20261118-140902-0002" onClose={() => {}} />);
    const panel = await screen.findByRole("complementary", { name: "Query at 14:09:02" });
    expect(
      await within(panel).findByRole("progressbar", { name: "2 of 640 files read" }),
    ).toBeVisible();
  });

  it("closes from its button and with Escape, but not while someone types", async () => {
    const onClose = vi.fn();
    renderScreen(
      <>
        <input aria-label="Elsewhere" />
        <QueryDetailPanel id="q-20261118-141012-0057" onClose={onClose} />
      </>,
    );
    await screen.findByRole("heading", { name: "Query at 14:09:12" });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Elsewhere" }), { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(2));
  });

  it("copies the SQL and says so", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    renderScreen(<QueryDetailPanel id="q-20261118-140530-0005" onClose={() => {}} />);
    fireEvent.click(await screen.findByRole("button", { name: "Copy SQL" }));
    expect(await screen.findByText("Copied the SQL")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("avg(t.minutes)"));
  });
});
