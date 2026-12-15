import { expect, test, type FrameLocator, type Page } from "@playwright/test";

// The three customer account templates run from their own source on the stand-in pages. The pages load no outside script.
const WIDTHS = ["desktop", "mobile"] as const;
const SCREENSHOT_DIRECTORY = process.env.POLISH_E2E_SCREENSHOTS;
const LOAD_FAILED = "Points for this order didn’t load";
const INVOICE_FAILED = "The invoice request didn’t finish";

// The order list is taller than the default window, and the modal is fixed to the frame, so a click on it needs the whole frame in view.
test.use({ viewport: { width: 1280, height: 1400 } });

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

function pageUrl(name: string, state: string, width: string): string {
  return `/gallery/${name}?${new URLSearchParams({ state, width })}`;
}

async function expectNoSideScroll(page: Page): Promise<void> {
  const overflow = await page.frames()[1].evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function takeScreenshot(page: Page, name: string, state: string, width: string): Promise<void> {
  if (SCREENSHOT_DIRECTORY) await page.getByTestId("extension-frame").screenshot({ path: `${SCREENSHOT_DIRECTORY}/${name}-${state}-${width}.png` });
}

test.describe("the gallery index", () => {
  test("lists the three templates under customer accounts, and nowhere else", async ({ page }) => {
    await page.goto("/gallery");

    const group = page.getByRole("region", { name: "Customer accounts" });
    for (const title of ["Customer account order status block", "Customer account order action", "Customer account profile block"]) {
      await expect(group.getByRole("link", { name: new RegExp(title) })).toBeVisible();
      await expect(page.getByRole("region", { name: "POS" }).getByRole("link", { name: new RegExp(title) })).toHaveCount(0);
    }
  });
});

test.describe("the template pages", () => {
  test("show the code with each file's target, the setup notes and the rules", async ({ page }) => {
    await page.goto("/gallery/account-order-action");

    await expect(page.getByRole("heading", { name: "Customer account order action", level: 1 })).toBeVisible();
    await expect(page.getByText("customer-account.order.action.menu-item.render").first()).toBeVisible();
    await expect(page.getByText("customer-account.order.action.render").first()).toBeVisible();
    await expect(page.getByText(/customer_read_orders/).first()).toBeVisible();
    await expect(page.getByText("CAC-ACT-01").first()).toBeVisible();
  });
});

for (const width of WIDTHS) {
  test.describe(`${width} width, order status block`, () => {
    const name = "account-order-status-block";

    test("shows the points, the balance and the tier on the order status page", async ({ page }) => {
      const errors = watchConsoleErrors(page);
      await page.goto(pageUrl(name, "earned", width));
      const preview = previewOf(page);
      await expect(preview.getByText("You earned 240 points from this order")).toBeVisible();
      await expect(preview.getByText("Your balance is 1,860 points")).toBeVisible();
      await expect(preview.getByText("Your tier is Gold")).toBeVisible();
      await takeScreenshot(page, name, "earned", width);
      await expectNoSideScroll(page);
      expect(errors).toEqual([]);
    });

    test("reads right for one point and shows no tier when there is none", async ({ page }) => {
      await page.goto(pageUrl(name, "one-point", width));
      const preview = previewOf(page);
      await expect(preview.getByText("You earned 1 point from this order")).toBeVisible();
      await expect(preview.getByText("Your balance is 1 point")).toBeVisible();
      await expect(preview.getByText(/Your tier/)).toHaveCount(0);
      await takeScreenshot(page, name, "one-point", width);
    });

    test("holds the space with a skeleton while it loads", async ({ page }) => {
      await page.goto(pageUrl(name, "loading", width));
      await expect(previewOf(page).locator("s-skeleton-paragraph")).toBeVisible();
      await takeScreenshot(page, name, "loading", width);
    });

    test("draws no card at all when the order earned nothing", async ({ page }) => {
      await page.goto(pageUrl(name, "empty", width));
      const preview = previewOf(page);
      await expect(preview.getByTestId("stand-in-account")).toBeVisible();
      await expect(preview.locator("s-banner")).toHaveCount(0);
      await expect(preview.locator("s-skeleton-paragraph")).toHaveCount(0);
      await expect(preview.getByTestId("extension-mount")).toBeHidden();
      await takeScreenshot(page, name, "empty", width);
    });

    for (const state of ["error", "offline"]) {
      test(`says the points did not load in the ${state} state, and Try again asks once more`, async ({ page }) => {
        await page.goto(pageUrl(name, state, width));
        const preview = previewOf(page);
        await expect(preview.getByText(LOAD_FAILED)).toBeVisible();
        await expect(preview.getByText("Check your connection, then try again")).toBeVisible();
        await takeScreenshot(page, name, state, width);
        await preview.getByText("Try again", { exact: true }).click();
        await expect(preview.getByText(LOAD_FAILED)).toBeVisible();
        await expectNoSideScroll(page);
      });
    }

    test("wraps the worst case without a sideways scroll", async ({ page }) => {
      await page.goto(pageUrl(name, "worst-case", width));
      const preview = previewOf(page);
      await expect(preview.getByText(/Platinum Plus Founding Circle Member with lifetime benefits/)).toBeVisible();
      await expect(preview.getByText("You earned 1,250,000 points from this order")).toBeVisible();
      await takeScreenshot(page, name, "worst-case", width);
      await expectNoSideScroll(page);
    });
  });

  test.describe(`${width} width, order action`, () => {
    const name = "account-order-action";

    test("shows the menu button in the order list and opens the modal with the order, then closes on Cancel", async ({ page }) => {
      const errors = watchConsoleErrors(page);
      await page.goto(pageUrl(name, "button", width));
      const preview = previewOf(page);
      await expect(preview.getByTestId("order-row")).toHaveCount(3);
      await expect(preview.getByTestId("action-modal")).toHaveCount(0);
      await expect(preview.getByText("Email invoice", { exact: true })).toBeVisible();
      await takeScreenshot(page, name, "button", width);

      await preview.getByText("Email invoice", { exact: true }).click();
      await expect(preview.getByTestId("action-modal")).toBeVisible();
      await expect(preview.getByText("Order #1042, placed Dec 1, 2026, total $116.00")).toBeVisible();
      await takeScreenshot(page, name, "pressed", width);
      await preview.getByText("Cancel", { exact: true }).click();
      await expect(preview.getByTestId("action-modal")).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test("closes and toasts when the invoice request goes through", async ({ page }) => {
      await page.goto(pageUrl(name, "open", width));
      const preview = previewOf(page);
      await expect(preview.getByText("Order #1042, placed Dec 1, 2026, total $116.00")).toBeVisible();
      await takeScreenshot(page, name, "open", width);
      await preview.getByTestId("action-modal").getByText("Email invoice", { exact: true }).click();
      await expect(preview.getByTestId("action-modal")).toHaveCount(0);
      await expect(preview.getByRole("status")).toContainText("Invoice requested");
    });

    test("holds the space for the order while it loads, and leaves the line out when it cannot load", async ({ page }) => {
      await page.goto(pageUrl(name, "loading", width));
      await expect(previewOf(page).locator("s-skeleton-paragraph")).toBeVisible();
      await takeScreenshot(page, name, "loading", width);

      await page.goto(pageUrl(name, "no-summary", width));
      await expect(previewOf(page).getByText("We’ll email the invoice to the address on your account")).toBeVisible();
      await expect(previewOf(page).getByText(/Order #/)).toHaveCount(0);
      await takeScreenshot(page, name, "no-summary", width);
    });

    for (const state of ["send-fails", "offline"]) {
      test(`keeps the modal open and says the request did not finish in the ${state} state`, async ({ page }) => {
        await page.goto(pageUrl(name, state, width));
        const preview = previewOf(page);
        await preview.getByTestId("action-modal").getByText("Email invoice", { exact: true }).click();
        await expect(preview.getByText(INVOICE_FAILED)).toBeVisible();
        await expect(preview.getByTestId("action-modal")).toBeVisible();
        await takeScreenshot(page, name, state, width);
        await expectNoSideScroll(page);
      });
    }

    test("shows the sending state while the server does not answer", async ({ page }) => {
      await page.goto(pageUrl(name, "no-answer", width));
      const preview = previewOf(page);
      await preview.getByTestId("action-modal").getByText("Email invoice", { exact: true }).click();
      await expect(preview.getByTestId("action-modal").locator("s-button[slot=primary-action]")).toHaveAttribute("data-loading", /.*/);
      await takeScreenshot(page, name, "no-answer", width);
    });

    test("wraps the worst case without a sideways scroll", async ({ page }) => {
      await page.goto(pageUrl(name, "worst-case", width));
      const preview = previewOf(page);
      await expect(preview.getByText(/#WHOLESALE-2026-12-001042-REPLACEMENT/)).toBeVisible();
      await takeScreenshot(page, name, "worst-case", width);
      await expectNoSideScroll(page);
    });
  });

  test.describe(`${width} width, profile block`, () => {
    const name = "account-profile-block";

    test("shows the heading, the sentence and a link that does not take the preview away", async ({ page }) => {
      const errors = watchConsoleErrors(page);
      await page.goto(pageUrl(name, "ready", width));
      const preview = previewOf(page);
      await expect(preview.getByRole("heading", { name: "Your wishlist" })).toBeVisible();
      await takeScreenshot(page, name, "ready", width);
      await preview.getByText("Open your wishlist", { exact: true }).click();
      await expect(preview.getByTestId("link-notice")).toHaveText("The buyer would open the extension page wishlist/");
      await expectNoSideScroll(page);
      expect(errors).toEqual([]);
    });

    test("wraps the worst case without a sideways scroll", async ({ page }) => {
      await page.goto(pageUrl(name, "worst-case", width));
      await expect(previewOf(page).getByText(/Your saved wishlist and the reminders we send/)).toBeVisible();
      await takeScreenshot(page, name, "worst-case", width);
      await expectNoSideScroll(page);
    });
  });
}
