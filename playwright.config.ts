import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  workers: 1,
  timeout: 90000,
  reporter: "list",
  expect: { timeout: 8000 },
  use: {
    actionTimeout: 8000,
    baseURL: process.env.TEST_URL || "http://127.0.0.1:3460",
    viewport: { width: 1440, height: 900 },
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ["--no-sandbox"],
      proxy: process.env.BROWSER_PROXY
        ? { server: process.env.BROWSER_PROXY }
        : undefined,
    },
  },
  webServer: process.env.TEST_URL
    ? undefined
    : {
        command: "npm run start -- -H 127.0.0.1 -p 3460",
        url: "http://127.0.0.1:3460",
        reuseExistingServer: true,
      },
});
