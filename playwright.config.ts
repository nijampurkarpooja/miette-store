import { defineConfig } from "@playwright/test";
import { testDatabaseUrl } from "./scripts/test-database";

const url = "http://localhost:3100";

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  forbidOnly: Boolean(process.env.CI),
  globalSetup: "./e2e/global-setup.ts",
  use: { baseURL: url },
  webServer: {
    command:
      "node scripts/reset-e2e-database.ts && DATABASE_URL=$E2E_DATABASE_URL pnpm build && DATABASE_URL=$E2E_DATABASE_URL pnpm start --port 3100",
    url,
    reuseExistingServer: false,
    env: {
      CRON_SECRET: "e2e-cron-secret",
      PAYMENT_GATEWAY: "pretend",
      E2E_DATABASE_URL: testDatabaseUrl("miette_e2e"),
    },
    timeout: 180_000,
  },
});
