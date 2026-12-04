import type { Page } from "@playwright/test";
import { fakeStudioServer } from "../../src/api/fakeStudioServer";

/**
 * Answers every Studio API request from the fixtures, through the fake server the contract tests
 * use: the same paths, methods, CSRF check and error bodies as iceblink.
 */
export async function serveFixtures(page: Page): Promise<void> {
  const server = fakeStudioServer();
  await page.route("**/studio/api/v1/**", async (route) => {
    const request = route.request();
    const body = request.postData();
    const response = await server.fetch(request.url(), {
      method: request.method(),
      headers: await request.allHeaders(),
      ...(body === null ? {} : { body }),
    });
    await route.fulfill({
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: await response.text(),
    });
  });
}
