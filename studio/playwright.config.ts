import { defineConfig, devices } from "@playwright/test";

/** The production build, served by `vite preview` with Studio's security headers. */
const STUDIO_URL = "http://127.0.0.1:4173/studio/";
/** The dev server: the only place the component gallery exists. */
const DEV_URL = "http://127.0.0.1:5173/studio/";
/** The Studio v2 boards are 1440px wide. */
const VIEWPORT = { width: 1440, height: 900 };

/**
 * Browser tests. The shell runs against the release build under Studio's CSP; the gallery runs
 * against the dev server. Visual snapshots are per platform and approved by a person: a missing
 * one is written and fails the run, so CI never passes on an unreviewed picture.
 */
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  expect: {
    toHaveScreenshot: { animations: "disabled", caret: "hide", maxDiffPixelRatio: 0.002 },
  },
  use: {
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "shell",
      testMatch: /shell\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], baseURL: STUDIO_URL, viewport: VIEWPORT },
    },
    {
      name: "screens",
      testMatch: /screens\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        baseURL: STUDIO_URL,
        viewport: VIEWPORT,
        timezoneId: "Asia/Kolkata",
        locale: "en-US",
      },
    },
    {
      name: "gallery",
      testMatch: /(gallery|viz)\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        baseURL: DEV_URL,
        viewport: VIEWPORT,
        // The design's story is told in IST; pictures with times must not depend on the machine.
        timezoneId: "Asia/Kolkata",
        locale: "en-US",
      },
    },
  ],
  webServer: [
    {
      command: "node node_modules/vite/bin/vite.js preview",
      url: STUDIO_URL,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "node node_modules/vite/bin/vite.js",
      url: `${DEV_URL}dev/gallery`,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
