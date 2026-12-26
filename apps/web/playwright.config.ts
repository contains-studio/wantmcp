import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests against the dev server and the in-process mock API (API_BASE_URL=mock, the
 * default in .dev.vars.example). The server starts fresh for every run, so the mock's seed data is
 * clean. Locally the installed Chrome is used; CI installs Playwright's Chromium.
 */
// E2E_PORT: another checkout may be running its suite on 5190 at the same time.
const PORT = Number(process.env.E2E_PORT ?? 5190);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  globalSetup: "./e2e/global-setup.ts",
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.CI ? undefined : "chrome",
    trace: "retain-on-failure",
    // SPEC 23: never counted as a visit, wherever the suite points.
    extraHTTPHeaders: { "x-sharelist-check": "1" },
  },
  projects: [
    // @phone-only: tests that set a phone's width themselves run on the phone project alone (no second run at the
    // same width on desktop); @phone tests run on both.
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: process.env.CI ? undefined : "chrome" }, grepInvert: /@phone-only/ },
    { name: "phone", use: { ...devices["Pixel 7"], channel: process.env.CI ? undefined : "chrome" }, grep: /@phone/ },
  ],
  webServer: {
    command: `node scripts/ensure-dev-vars.mjs && node node_modules/@react-router/dev/bin.cjs dev --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/`,
    // E2E_REUSE=1: run against a dev server already on the port (to run the suite twice against one mock).
    reuseExistingServer: !!process.env.E2E_REUSE,
    timeout: 120_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
