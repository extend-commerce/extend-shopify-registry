import { defineConfig } from "vitest/config";

export default defineConfig({
  // tsconfig keeps `jsx: preserve` for Next, so tell the test transform to compile it.
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    include: ["registry/**/*.test.{ts,tsx}", "scripts/**/*.test.mjs"],
  },
});
