import { expect, test, type Page } from "@playwright/test";

import { PREVIEW_DEFINITIONS, PREVIEW_WIDTHS } from "@/app/gallery/_templates/preview-definitions";

const PHONE_VIEWPORT = { width: 375, height: 812 };
const TEMPLATE_NAMES = Object.keys(PREVIEW_DEFINITIONS);

test.use({ viewport: PHONE_VIEWPORT });

async function readOverflow(page: Page): Promise<{ scrollWidth: number; clientWidth: number }> {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
}

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await readOverflow(page);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

test.describe("the gallery on a phone", () => {
  test("the gallery index fits a 375px screen", async ({ page }) => {
    await page.goto("/gallery");

    await expectNoSidewaysScroll(page);
  });

  for (const templateName of TEMPLATE_NAMES) {
    const definition = PREVIEW_DEFINITIONS[templateName];

    test.describe(templateName, () => {
      for (const width of PREVIEW_WIDTHS) {
        for (const state of definition.states) {
          test(`fits a 375px screen in the ${state.label} state at ${width.label} width`, async ({ page }) => {
            await page.goto(`/gallery/${templateName}?state=${state.key}&width=${width.key}`);
            await expect(page.getByRole("region", { name: "Preview" })).toBeVisible();

            await expectNoSidewaysScroll(page);
          });
        }
      }
    });
  }

  test("the list page fits a 375px screen with pasted JSON in the worst case state", async ({ page }) => {
    await page.goto("/gallery/list-page?state=worst-case");
    const rows = Array.from({ length: 3 }, (_, index) => ({
      name: `#${1001 + index}`,
      customer: { name: "A customer with a rather long name to push the columns wide" },
      total: { amount: "1234.50", currencyCode: "USD" },
    }));
    await page.getByRole("textbox", { name: "Sample rows (JSON)" }).fill(JSON.stringify(rows));
    await expect(page.getByText(/^3 rows\. Columns/)).toBeVisible();
    await expect(page.getByRole("group", { name: "Worst case" })).toBeVisible();

    await expectNoSidewaysScroll(page);
  });

  test("the list page fits a 375px screen with invalid pasted JSON in the panel", async ({ page }) => {
    await page.goto("/gallery/list-page");
    await page.getByRole("textbox", { name: "Sample rows (JSON)" }).fill("{ not json at all, and a very long unbroken message follows");

    await expectNoSidewaysScroll(page);
  });
});
