import { expect, test, type FrameLocator, type Page } from "@playwright/test";

// The throwaway extensions in tests/fixtures run from their unmodified source on the stand-in pages.
// These pages do not load polaris-2.js, so these tests need no network.
const WIDTHS = ["desktop", "mobile"] as const;
const FIXTURE_PAGES = {
  checkout: "checkout-runtime-fixture",
  thankYou: "thank-you-runtime-fixture",
  orderStatus: "order-status-runtime-fixture",
  orderAction: "order-action-runtime-fixture",
  profile: "profile-runtime-fixture",
  accountPage: "account-page-runtime-fixture",
  orderPage: "order-page-runtime-fixture",
} as const;
const SCREENSHOT_DIRECTORY = process.env.POLISH_E2E_SCREENSHOTS;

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
    test("the checkout page shows the block, the cart in the order summary, and follows an added line", async ({ page }) => {
      const errors = watchConsoleErrors(page);
      await page.goto(pageUrl(FIXTURE_PAGES.checkout, { width }));
      const preview = previewOf(page);
      await expect(preview.getByText("Add something small")).toBeVisible();
      await expect(page.getByText("Approximate preview, not Shopify’s own page")).toBeVisible();
      if (width === "mobile") await preview.getByRole("button", { name: /Show order summary/ }).click();
      await expect(preview.getByTestId("summary-line")).toHaveCount(3);
      await expect(preview.getByTestId("summary-total")).toContainText("$130.75");
      await takeScreenshot(page, "checkout", width);

      await preview.getByText("Add a beeswax wrap").click();
      await expect(preview.getByTestId("summary-line")).toHaveCount(4);
      await expect(preview.getByTestId("summary-total")).toContainText("$144.75");
      await expect(preview.getByTestId("item-count")).toHaveText("5 items in your order");
      await expectNoSideScroll(page);
      expect(errors).toEqual([]);
    });

    test("the checkout page shows the error when the add fails, and no add button when the instructions say no", async ({ page }) => {
      await page.goto(pageUrl(FIXTURE_PAGES.checkout, { state: "add-fails", width }));
      const preview = previewOf(page);
      await preview.getByText("Add a beeswax wrap").click();
      await expect(preview.getByText("We couldn't add that. Please try again.")).toBeVisible();
      await takeScreenshot(page, "checkout-add-fails", width);

      await page.goto(pageUrl(FIXTURE_PAGES.checkout, { state: "not-allowed", width }));
      await expect(previewOf(page).getByText("Adding items is not available at this step")).toBeVisible();
    });

    test("the thank-you page shows the confirmation, the survey block and the order summary", async ({ page }) => {
      const errors = watchConsoleErrors(page);
      await page.goto(pageUrl(FIXTURE_PAGES.thankYou, { width }));
      const preview = previewOf(page);
      await expect(preview.getByText("How was ordering, order 1042?")).toBeVisible();
      await expect(preview.getByRole("heading", { name: "Thank you for your order" })).toBeVisible();
      await takeScreenshot(page, "thank-you", width);
      await preview.getByText("Send 5 out of 5").click();
      await expect(preview.getByText("Thanks for the feedback.")).toBeVisible();
      await expectNoSideScroll(page);
      expect(errors).toEqual([]);
    });

    test("the order status page shows the shipment from the Customer Account API and the order's lines", async ({ page }) => {
      const errors = watchConsoleErrors(page);
      await page.goto(pageUrl(FIXTURE_PAGES.orderStatus, { width }));
      const preview = previewOf(page);
      await expect(preview.getByText("Latest shipment status: Out for delivery")).toBeVisible();
      await expect(preview.getByTestId("summary-line")).toHaveCount(3);
      await takeScreenshot(page, "order-status", width);
      await expectNoSideScroll(page);
      expect(errors).toEqual([]);
    });

    test("the order list opens the action's modal from its menu item and closes it again", async ({ page }) => {
      const errors = watchConsoleErrors(page);
      await page.goto(pageUrl(FIXTURE_PAGES.orderAction, { width }));
      const preview = previewOf(page);
      await expect(preview.getByTestId("order-row")).toHaveCount(3);
      await expect(preview.getByTestId("action-modal")).toHaveCount(0);
      await takeScreenshot(page, "order-list", width);

      await preview.getByText("Report a problem", { exact: true }).click();
      await expect(preview.getByTestId("action-modal")).toBeVisible();
      await expect(preview.getByText("Report a problem with this order")).toBeVisible();
      await takeScreenshot(page, "order-action-modal", width);
      await preview.getByText("Cancel").click();
      await expect(preview.getByTestId("action-modal")).toHaveCount(0);

      await preview.getByText("Report a problem", { exact: true }).click();
      await preview.getByText("Send report").click();
      await expect(preview.getByTestId("action-modal")).toHaveCount(0);
      await expect(preview.getByRole("status")).toContainText("Report sent");
      expect(errors).toEqual([]);
    });

    test("the order action's modal opens at once for the state that asks, and shows the failure when the send fails", async ({ page }) => {
      await page.goto(pageUrl(FIXTURE_PAGES.orderAction, { state: "send-fails", width }));
      const preview = previewOf(page);
      await expect(preview.getByTestId("action-modal")).toBeVisible();
      await preview.getByText("Send report").click();
      await expect(preview.getByText("We couldn't send your report. Please try again.")).toBeVisible();
      await takeScreenshot(page, "order-action-fails", width);
    });

    test("the profile page keeps the preview in place when the block's link is pressed, and says where it would go", async ({ page }) => {
      await page.goto(pageUrl(FIXTURE_PAGES.profile, { width }));
      const preview = previewOf(page);
      await expect(preview.getByRole("heading", { name: "Your wishlist" })).toBeVisible();
      await takeScreenshot(page, "profile", width);
      await preview.getByText("Open your wishlist").click();
      await expect(preview.getByTestId("link-notice")).toHaveText("The buyer would open the extension page wishlist/");
      await expect(preview.getByRole("heading", { name: "Your wishlist" })).toBeVisible();
      await expectNoSideScroll(page);
    });

    test("the full page shows the heading, the list from the app server and the toast from its action", async ({ page }) => {
      const errors = watchConsoleErrors(page);
      await page.goto(pageUrl(FIXTURE_PAGES.accountPage, { width }));
      const preview = previewOf(page);
      await expect(preview.getByText("Enamel camp mug, speckled blue")).toBeVisible();
      await takeScreenshot(page, "account-page", width);
      await preview.getByText("Share wishlist").click();
      await expect(preview.getByRole("status")).toContainText("Link copied");
      await expectNoSideScroll(page);
      expect(errors).toEqual([]);
    });

    test("the full page shows its empty and failed states", async ({ page }) => {
      await page.goto(pageUrl(FIXTURE_PAGES.accountPage, { state: "empty", width }));
      await expect(previewOf(page).getByText("Nothing saved yet")).toBeVisible();
      await page.goto(pageUrl(FIXTURE_PAGES.accountPage, { state: "failed", width }));
      await expect(previewOf(page).getByText("We couldn't load your wishlist")).toBeVisible();
    });

    test("the order page shows its lines and goes back with the navigation stand-in", async ({ page }) => {
      await page.goto(pageUrl(FIXTURE_PAGES.orderPage, { width }));
      const preview = previewOf(page);
      await expect(preview.getByText("Return items from #1042")).toBeVisible();
      await expect(preview.getByText("2 x Enamel camp mug")).toBeVisible();
      await takeScreenshot(page, "order-page", width);
      await preview.getByText("Back to orders").click();
      await expect(preview.getByTestId("link-notice")).toHaveText("The buyer would go to shopify:customer-account/orders");
      await expectNoSideScroll(page);
    });

    test("a long list of lines scrolls inside the page and does not push it sideways", async ({ page }) => {
      await page.goto(pageUrl(FIXTURE_PAGES.orderPage, { state: "many-lines", width }));
      await expect(previewOf(page).getByText(/Hand-dyed indigo linen tablecloth/)).toBeVisible();
      await takeScreenshot(page, "order-page-long", width);
      await expectNoSideScroll(page);
    });
  });
}

test("the width switch changes the frame and the page keeps the choice in its address", async ({ page }) => {
  await page.goto(pageUrl(FIXTURE_PAGES.checkout, { width: "desktop" }));
  const frame = page.getByTestId("extension-frame");
  await expect(frame).toHaveAttribute("data-screen-width", "1100");
  await page.getByRole("button", { name: "Phone" }).click();
  await expect(frame).toHaveAttribute("data-width", "mobile");
  await expect(frame).toHaveAttribute("data-screen-width", "390");
  expect(new URL(page.url()).searchParams.get("width")).toBe("mobile");
  await expect(previewOf(page).getByRole("button", { name: /Show order summary/ })).toBeVisible();
});

test("the state switch reloads the preview with the chosen state", async ({ page }) => {
  await page.goto(pageUrl(FIXTURE_PAGES.checkout));
  await page.getByRole("button", { name: "Add fails" }).click();
  await page.frames()[1].waitForURL(/state=add-fails/);
  await expect(previewOf(page).getByText("Add something small")).toBeVisible();
  await previewOf(page).getByText("Add a beeswax wrap").click();
  await expect(previewOf(page).getByText("We couldn't add that. Please try again.")).toBeVisible();
  expect(new URL(page.url()).searchParams.get("state")).toBe("add-fails");
});
