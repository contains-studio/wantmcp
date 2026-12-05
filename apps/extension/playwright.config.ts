import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  // One browser with the extension loaded, shared by the tests in order.
  workers: 1,
  fullyParallel: false,
  timeout: 30_000,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
});
