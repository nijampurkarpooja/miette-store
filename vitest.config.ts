import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    fileParallelism: false,
    globalSetup: ["./vitest.global-setup.ts"],
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
  },
});
