import { HttpApi } from "./HttpApi";
import type { StudioApi } from "./StudioApi";

/**
 * The API Studio talks to: iceblink over HTTP, or the fixtures when VITE_API=fixtures in a dev
 * build or a test. A release build replaces import.meta.env.DEV with false, so the fixtures
 * never reach dist (scripts/check-dist.mjs checks).
 */
export async function createApi(): Promise<StudioApi> {
  if (import.meta.env.DEV && import.meta.env.VITE_API === "fixtures") {
    const { FixtureApi } = await import("./FixtureApi");
    return new FixtureApi();
  }
  return new HttpApi();
}
