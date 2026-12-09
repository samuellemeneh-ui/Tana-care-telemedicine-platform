import { defineConfig } from "@playwright/test"

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3099",
    channel: process.env.CI ? undefined : "chrome",
    trace: "on-first-retry",
  },
  webServer: {
    command: "npm run start -- -p 3099",
    url: "http://127.0.0.1:3099",
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
})
