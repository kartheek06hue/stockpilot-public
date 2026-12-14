import { defineConfig, devices } from "@playwright/test";

const port = process.env.STOCKPILOT_TEST_PORT || "3173";
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: 2,
  timeout: 45_000,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 1050 },
    baseURL: `${origin}${base}/`,
    launchOptions: { executablePath: process.env.STOCKPILOT_CHROMIUM },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm start",
    url: `${origin}${base}/`,
    env: { PORT: port },
    reuseExistingServer: false,
  },
});
