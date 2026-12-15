import { defineConfig } from "@playwright/test";

const url = "http://localhost:3100";

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  forbidOnly: Boolean(process.env.CI),
  globalSetup: "./e2e/global-setup.ts",
  use: { baseURL: url },
  webServer: {
    command: "pnpm build && pnpm start --port 3100",
    url,
    reuseExistingServer: false,
    env: { CRON_SECRET: "e2e-cron-secret" },
    timeout: 180_000,
  },
});
