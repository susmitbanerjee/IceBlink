import { describe, expect, it } from "vitest";
import { createApi } from "./createApi";
import { FIXTURE_MARKER } from "./FixtureApi";

describe("createApi", () => {
  it("answers from the fixtures in tests, where VITE_API=fixtures", async () => {
    expect(import.meta.env.VITE_API).toBe("fixtures");
    const api = await createApi();
    expect("marker" in api ? api.marker : undefined).toBe(FIXTURE_MARKER);
  });
});
