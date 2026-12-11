import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.POLISH_E2E_PORT ?? 4318);
const BASE_URL = `http://127.0.0.1:${PORT}`;

// The gallery loads Shopify's polaris-2.js from its CDN, so these tests need network access.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: BASE_URL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `node scripts/build-pos-previews.mjs --with-fixture && pnpm exec next dev --turbopack --port ${PORT}`,
    url: `${BASE_URL}/gallery`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
