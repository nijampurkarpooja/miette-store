import { defineConfig } from "@playwright/test";

const url = "http://localhost:3100";

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: url },
  webServer: {
    command: "pnpm build && pnpm start --port 3100",
    url,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
