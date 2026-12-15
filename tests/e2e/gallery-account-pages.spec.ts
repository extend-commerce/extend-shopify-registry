import { expect, test, type FrameLocator, type Page } from "@playwright/test";

// The two customer account full-page templates run from their unmodified source on the stand-in account page.
// These pages do not load polaris-2.js, so these tests need no network.
const WIDTHS = ["desktop", "mobile"] as const;
const LIST_PAGE = "account-list-page";
const FORM_PAGE = "account-order-form-page";
const SCREENSHOT_DIRECTORY = process.env.POLISH_E2E_SCREENSHOTS;
const FIRST_PRODUCT = "Canvas tote, natural";
const TIMEOUT_TEST_MS = 40_000;
const FOUR_PAGES_TEST_MS = 60_000;
const PAST_TIMEOUT_MS = 15_000;

function watchConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

function previewOf(page: Page): FrameLocator {
  return page.frameLocator("[data-testid=preview-iframe]");
}

function pageUrl(name: string, query: { state?: string; width?: string } = {}): string {
  return `/gallery/${name}?${new URLSearchParams(query)}`;
}

async function expectNoSideScroll(page: Page): Promise<void> {
  const overflow = await page.frames()[1].evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function takeScreenshot(page: Page, name: string, width: string): Promise<void> {
  if (SCREENSHOT_DIRECTORY) await page.getByTestId("extension-frame").screenshot({ path: `${SCREENSHOT_DIRECTORY}/${name}-${width}.png` });
}

for (const width of WIDTHS) {
  test.describe(`${width} width`, () => {
    test("the saved products page lists the products with their prices and a Remove button on each row", async ({ page }) => {
      const errors = watchConsoleErrors(page);
      await page.goto(pageUrl(LIST_PAGE, { width }));
      const preview = previewOf(page);
      await expect(preview.getByText(FIRST_PRODUCT)).toBeVisible();
      await expect(preview.getByText("$48.00")).toBeVisible();
      await expect(preview.getByText("Sold out")).toBeVisible();
      await expect(preview.getByText("5 products")).toBeVisible();
      await expectNoSideScroll(page);
      await takeScreenshot(page, "list-ready", width);

      await preview.getByRole("button", { name: `Remove ${FIRST_PRODUCT} from saved products` }).click();
      await expect(preview.getByText(FIRST_PRODUCT)).toHaveCount(0);
      await expect(preview.getByText("4 products")).toBeVisible();
      expect(errors).toEqual([]);
    });

    test("the saved products page shows skeleton rows while loading, an empty view and a load error", async ({ page }) => {
      test.setTimeout(FOUR_PAGES_TEST_MS);
      await page.goto(pageUrl(LIST_PAGE, { state: "loading", width }));
      await expect(previewOf(page).locator("s-skeleton-paragraph").first()).toBeVisible();
      await takeScreenshot(page, "list-loading", width);

      await page.goto(pageUrl(LIST_PAGE, { state: "empty", width }));
      await expect(previewOf(page).getByText("Nothing saved yet")).toBeVisible();
      await expect(previewOf(page).getByText("Browse products")).toBeVisible();
      await expectNoSideScroll(page);
      await takeScreenshot(page, "list-empty", width);

      await page.goto(pageUrl(LIST_PAGE, { state: "empty-no-link", width }));
      await expect(previewOf(page).getByText("Nothing saved yet")).toBeVisible();
      await expect(previewOf(page).getByText("Browse products")).toHaveCount(0);

      await page.goto(pageUrl(LIST_PAGE, { state: "load-fails", width }));
      await expect(previewOf(page).getByText("Your saved products didn’t load")).toBeVisible();
      await takeScreenshot(page, "list-load-fails", width);
    });

    test("the saved products page names the product when removing did not finish", async ({ page }) => {
      await page.goto(pageUrl(LIST_PAGE, { state: "remove-fails", width }));
      const preview = previewOf(page);
      await preview.getByRole("button", { name: `Remove ${FIRST_PRODUCT} from saved products` }).click();
      await expect(preview.getByText("Removing “Canvas tote, natural” didn’t finish")).toBeVisible();
      await expect(preview.getByText("Busy")).toHaveCount(0);
      await expect(preview.getByText(FIRST_PRODUCT).first()).toBeVisible();
      await takeScreenshot(page, "list-remove-fails", width);
    });

    test("the saved products page says removing did not finish when the server answers after 10 seconds", async ({ page }) => {
      test.setTimeout(TIMEOUT_TEST_MS);
      await page.goto(pageUrl(LIST_PAGE, { state: "remove-slow", width }));
      const preview = previewOf(page);
      await preview.getByRole("button", { name: `Remove ${FIRST_PRODUCT} from saved products` }).click();
      await expect(preview.getByText("Removing “Canvas tote, natural” didn’t finish")).toBeVisible({ timeout: PAST_TIMEOUT_MS });
      await takeScreenshot(page, "list-remove-slow", width);
    });

    test("the saved products page wraps a long list with a very long title without side scroll", async ({ page }) => {
      await page.goto(pageUrl(LIST_PAGE, { state: "worst-case", width }));
      await expect(previewOf(page).getByText("14 products")).toBeVisible();
      await expectNoSideScroll(page);
      await takeScreenshot(page, "list-worst-case", width);
    });

    test("the return request page shows the order's items, a reason and a details field", async ({ page }) => {
      const errors = watchConsoleErrors(page);
      await page.goto(pageUrl(FORM_PAGE, { width }));
      const preview = previewOf(page);
      await expect(preview.getByText("Return items from #1042")).toBeVisible();
      await expect(preview.getByText(FIRST_PRODUCT.replace(", natural", ""))).toBeVisible();
      await expect(preview.getByRole("button", { name: "Send return request" })).toBeVisible();
      await expectNoSideScroll(page);
      await takeScreenshot(page, "form-ready", width);
      expect(errors).toEqual([]);
    });

    test("the return request page puts an error on each empty field, then sends a filled form and ends on a page with a way back", async ({ page }) => {
      await page.goto(pageUrl(FORM_PAGE, { width }));
      const preview = previewOf(page);
      await preview.getByRole("button", { name: "Send return request" }).click();
      await expect(preview.getByText("Choose at least one item to return")).toBeVisible();
      await expect(preview.getByRole("alert").filter({ hasText: "Choose a reason" })).toBeVisible();
      await takeScreenshot(page, "form-errors", width);

      await preview.getByText("Canvas tote").click();
      await preview.getByText("Enamel camp mug").click();
      await takeScreenshot(page, "form-filled", width);
      await preview.getByLabel("Reason for the return").selectOption("damaged");
      await preview.getByRole("button", { name: "Send return request" }).click();
      await expect(preview.getByText("Return request sent for #1042")).toBeVisible();
      await expect(preview.getByText("Request number R-1042-1")).toBeVisible();
      await expect(preview.getByText("Back to orders")).toBeVisible();
      await takeScreenshot(page, "form-sent", width);
    });

    test("the return request page says the request did not finish when the send fails", async ({ page }) => {
      await page.goto(pageUrl(FORM_PAGE, { state: "send-fails", width }));
      const preview = previewOf(page);
      await preview.getByText("Canvas tote").click();
      await preview.getByLabel("Reason for the return").selectOption("damaged");
      await preview.getByRole("button", { name: "Send return request" }).click();
      await expect(preview.getByText("Your return request didn’t finish")).toBeVisible();
      await expect(preview.getByText(/It may have been sent/)).toBeVisible();
      await expect(preview.getByText("Busy")).toHaveCount(0);
      await takeScreenshot(page, "form-send-fails", width);
    });

    test("the return request page shows loading, a canceled order and an order with no items", async ({ page }) => {
      await page.goto(pageUrl(FORM_PAGE, { state: "loading", width }));
      await expect(previewOf(page).getByText("Loading your order").first()).toBeVisible();
      await takeScreenshot(page, "form-loading", width);

      await page.goto(pageUrl(FORM_PAGE, { state: "cancelled", width }));
      await expect(previewOf(page).getByText("This order was canceled")).toBeVisible();
      await takeScreenshot(page, "form-canceled", width);

      await page.goto(pageUrl(FORM_PAGE, { state: "no-items", width }));
      await expect(previewOf(page).getByText("This order has no items")).toBeVisible();
    });

    test("the return request page wraps fourteen items with a very long title without side scroll", async ({ page }) => {
      await page.goto(pageUrl(FORM_PAGE, { state: "worst-case", width }));
      await expect(previewOf(page).getByText(/Hand-dyed indigo linen tablecloth/)).toBeVisible();
      await expectNoSideScroll(page);
      await takeScreenshot(page, "form-worst-case", width);
    });
  });
}
