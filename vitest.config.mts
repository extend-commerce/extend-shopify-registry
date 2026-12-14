import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const rootDirectory = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: { alias: { "@": rootDirectory } },
  // tsconfig keeps `jsx: preserve` for Next, so tell the test transform to compile it.
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          globalSetup: ["app/gallery/_pos/runtime/build-fixture-bundles.global-setup.ts", "app/gallery/_extensions/runtime/build-extension-fixture-bundles.global-setup.ts"],
          include: [
            "app/**/*.test.{ts,tsx}",
            "lib/**/*.test.ts",
            "registry/**/*.test.{ts,tsx}",
            "scripts/**/*.test.mjs",
          ],
        },
      },
      {
        extends: true,
        test: {
          name: "mcp",
          include: ["tests/mcp/**/*.test.ts"],
          globalSetup: ["tests/mcp/start-dev-server.ts"],
          testTimeout: 30_000,
          hookTimeout: 120_000,
        },
      },
    ],
  },
});
