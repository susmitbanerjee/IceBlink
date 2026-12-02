import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KeyValue } from "./KeyValue";

describe("KeyValue", () => {
  it("pairs each key with its value in a description list", () => {
    render(
      <KeyValue
        items={[
          { key: "Catalog", value: "AWS Glue · ap-south-1" },
          { key: "Partitioned by", value: "day(created_at)", mono: true },
        ]}
      />,
    );
    const terms = screen.getAllByRole("term").map((term) => term.textContent);
    const definitions = screen.getAllByRole("definition").map((value) => value.textContent);
    expect(terms).toEqual(["Catalog", "Partitioned by"]);
    expect(definitions).toEqual(["AWS Glue · ap-south-1", "day(created_at)"]);
  });
});
