import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Metric } from "./Metric";
import { MetricStrip } from "./MetricStrip";
import { Tag } from "./Tag";

describe("MetricStrip", () => {
  it("lists every metric as a term and its value in one strip", () => {
    render(
      <MetricStrip label="Today">
        <Metric label="Queries today" value="8,634" aside={<Tag tone="ok">+12%</Tag>} />
        <Metric label="p95 latency" value="1.9 s" aside="p50 1.1 s" />
      </MetricStrip>,
    );
    const strip = screen.getByLabelText("Today");
    expect(
      within(strip)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual(["Queries today", "p95 latency"]);
    expect(
      within(strip)
        .getAllByRole("definition")
        .map((value) => value.textContent),
    ).toEqual(["8,634+12%", "1.9 sp50 1.1 s"]);
  });
});
