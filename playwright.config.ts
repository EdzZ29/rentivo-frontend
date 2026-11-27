import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against the production build (`npm run build` first) on port 3011 and the
 * backend with demo data (specs/001-landing-page/quickstart.md). Uses the system Chrome — no
 * browser download.
 */
const PORT = 3011;
export const API_URL = process.env.E2E_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  fullyParallel: true,
  retries: 0,
  reporter: [["list"]],
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "mobile",
      // These suites set their own widths or start their own server: run them once (desktop).
      testIgnore: [/resilience.spec/, /responsive.spec/],
      use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 360, height: 640 }, isMobile: false, hasTouch: true },
    },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 60_000,
    env: { API_URL, NEXT_PUBLIC_API_URL: API_URL },
  },
});
