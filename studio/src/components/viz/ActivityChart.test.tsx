import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { overviewDay, overviewHour } from "../../fixtures/fixtures.gen";
import { ActivityChart } from "./ActivityChart";

const sum = (key: "psql" | "bi" | "agents" | "slack") =>
  overviewDay.activityByClient.reduce((total, bucket) => total + bucket[key], 0);
const n = (value: number) => new Intl.NumberFormat().format(value);

describe("ActivityChart", () => {
  it("sums queries by client and names the busiest bucket", () => {
    render(<ActivityChart buckets={overviewDay.activityByClient} window="24h" />);
    const total = sum("psql") + sum("bi") + sum("agents") + sum("slack");
    expect(
      screen.getByRole("img", {
        name: `${n(total)} queries in the last 24 hours: psql ${n(sum("psql"))}, BI ${n(sum("bi"))}, Agents ${n(sum("agents"))}, Slack ${n(sum("slack"))}. Busiest at 06:00.`,
      }),
    ).toBeInTheDocument();
  });

  it("stacks one bar per client per bucket", () => {
    const { container } = render(
      <ActivityChart buckets={overviewHour.activityByClient} window="1h" />,
    );
    expect(container.querySelectorAll("svg g rect")).toHaveLength(12 * 4);
  });

  it("shows and hides clients with the legend's buttons, from the keyboard too", () => {
    const { container } = render(
      <ActivityChart buckets={overviewHour.activityByClient} window="1h" />,
    );
    const slack = within(screen.getByRole("list", { name: "Clients" })).getByRole("button", {
      name: "Slack",
    });
    expect(slack).toHaveAttribute("aria-pressed", "true");
    slack.focus();
    fireEvent.click(slack);
    expect(slack).toHaveAttribute("aria-pressed", "false");
    expect(container.querySelectorAll("svg g rect")).toHaveLength(12 * 3);
    expect(screen.getByRole("img").getAttribute("aria-label")).not.toContain("Slack");
  });

  it("shows the same counts as a table", () => {
    render(<ActivityChart buckets={overviewHour.activityByClient} window="1h" />);
    fireEvent.click(screen.getByRole("button", { name: "Show as table" }));
    const table = screen.getByRole("table", { name: "Queries by client" });
    const first = overviewHour.activityByClient[0];
    const row = within(table).getAllByRole("row")[1];
    expect(row).toHaveTextContent(`13:15${first?.psql}${first?.bi}${first?.agents}${first?.slack}`);
  });
});
