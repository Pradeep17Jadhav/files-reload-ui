import { defineConfig, devices } from "@playwright/test";

/** Runs against the production build: `npm run build` first. */
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/fixtures.ts",
  outputDir: "test-results",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: 4,
  reporter: "line",
  use: { baseURL: "http://localhost:4173", trace: "off", actionTimeout: 10_000 },
  webServer: { command: "npm run preview", url: "http://localhost:4173", reuseExistingServer: true },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "firefox", use: { ...devices["Desktop Firefox"], launchOptions: { firefoxUserPrefs: {
      // Firefox shows these types in a tab once they are saved, which hides the download from Playwright.
      "browser.download.viewableInternally.enabledTypes": "",
    } } } },
    { name: "webkit", use: devices["Desktop Safari"] },
  ],
});
