import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const WIDTHS = ["desktop", "mobile"] as const;
const STATES = {
  "checkout-banner": ["info", "success", "warning", "critical", "long", "empty"],
  "checkout-order-note": ["empty", "saved", "longest", "slow", "late", "save-fails", "not-allowed"],
  "checkout-metafield-field": ["off", "on", "slow", "late", "save-fails", "not-allowed"],
} as const;
const SCREENSHOT_DIRECTORY = process.env.POLISH_E2E_SCREENSHOTS;
const SECONDARY_BORDER = "rgb(222, 222, 222)";
const TRANSPARENT_GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");
const PRIMARY_FILL = "rgb(0, 91, 211)";

test.beforeEach(async ({ page }) => {
  // Outside images are stubbed with an empty answer, so the run needs no network for them.
  await page.route((url) => !["127.0.0.1", "localhost"].includes(url.hostname), (route) =>
    route.request().resourceType() === "image" ? route.fulfill({ status: 200, contentType: "image/gif", body: TRANSPARENT_GIF }) : route.continue(),
  );
});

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

async function takeScreenshot(page: Page, name: string): Promise<void> {
  if (SCREENSHOT_DIRECTORY) await page.getByTestId("extension-frame").screenshot({ path: `${SCREENSHOT_DIRECTORY}/${name}.png` });
}

async function readStyle(locator: ReturnType<FrameLocator["locator"]>, property: "borderTopColor" | "backgroundColor" | "borderTopWidth"): Promise<string> {
  return locator.evaluate((element, name) => getComputedStyle(element.shadowRoot?.querySelector(".control") ?? element)[name as "borderTopColor"], property);
}

for (const [name, states] of Object.entries(STATES)) {
  for (const width of WIDTHS) {
    test(`${name} draws every state at ${width} width with no side scroll and no console error`, async ({ page }) => {
      const errors = watchConsoleErrors(page);
      for (const state of states) {
        await page.goto(pageUrl(name, state, width));
        await expect(page.getByTestId("extension-frame")).toBeVisible();
        await expect(previewOf(page).getByText("Pay now")).toBeVisible();
        await expectNoSideScroll(page);
        await takeScreenshot(page, `${name}-${state}-${width}`);
      }
      expect(errors).toEqual([]);
    });
  }
}

test.describe("checkout banner", () => {
  test("shows the merchant's message, lets the buyer dismiss it, and never lets them dismiss a critical one", async ({ page }) => {
    await page.goto(pageUrl("checkout-banner", "info", "desktop"));
    const preview = previewOf(page);
    await expect(preview.getByText("Free shipping on orders over $75")).toBeVisible();
    await preview.getByText("Dismiss").click();
    await expect(preview.getByText("Free shipping on orders over $75")).toHaveCount(0);

    await page.goto(pageUrl("checkout-banner", "critical", "desktop"));
    await expect(previewOf(page).getByText("Payments are slower than usual")).toBeVisible();
    await expect(previewOf(page).getByText("Dismiss")).toBeHidden();
  });

  test("draws nothing when the merchant has set no text", async ({ page }) => {
    await page.goto(pageUrl("checkout-banner", "empty", "desktop"));
    await expect(previewOf(page).locator("s-banner")).toHaveCount(0);
  });
});

test.describe("checkout order note", () => {
  test("saves the instructions and says they are saved", async ({ page }) => {
    await page.goto(pageUrl("checkout-order-note", "empty", "mobile"));
    const preview = previewOf(page);
    await preview.locator("s-text-area textarea").fill("Leave it with the doorman");
    await preview.getByText("Save instructions").click();
    await expect(preview.getByText("Instructions saved")).toBeVisible();
  });

  test("says saving did not finish and keeps the words when the save fails", async ({ page }) => {
    await page.goto(pageUrl("checkout-order-note", "save-fails", "desktop"));
    const preview = previewOf(page);
    await preview.locator("s-text-area textarea").fill("Leave it with the doorman");
    await preview.getByText("Save instructions").click();
    await expect(preview.getByText("Your instructions didn’t finish saving. Save them again, or continue without them.")).toBeVisible();
    await expect(preview.locator("s-text-area textarea")).toHaveValue("Leave it with the doorman");
    await expect(preview.getByText("Accelerated checkout")).toHaveCount(0);
  });

  test("draws nothing when the instructions say the note cannot change", async ({ page }) => {
    await page.goto(pageUrl("checkout-order-note", "not-allowed", "desktop"));
    await expect(previewOf(page).locator("s-text-area")).toHaveCount(0);
  });
});

test.describe("checkout metafield field", () => {
  test("keeps the switch on after the write lands", async ({ page }) => {
    await page.goto(pageUrl("checkout-metafield-field", "off", "mobile"));
    const preview = previewOf(page);
    await preview.locator("s-switch input").click();
    await expect(preview.locator("s-switch input")).toBeChecked();
    await expect(preview.locator("s-banner")).toHaveCount(0);
  });

  test("puts the switch back and says it did not finish when the write fails", async ({ page }) => {
    await page.goto(pageUrl("checkout-metafield-field", "save-fails", "desktop"));
    const preview = previewOf(page);
    await preview.locator("s-switch input").click();
    await expect(preview.getByText("Your gift receipt choice didn’t finish saving")).toBeVisible();
    await expect(preview.locator("s-switch input")).not.toBeChecked();
  });
});

test.describe("the look of buttons", () => {
  test("draws a secondary button with a thin grey border and no fill, and Pay now as an enabled solid primary", async ({ page }) => {
    await page.goto(pageUrl("checkout-order-note", "saved", "desktop"));
    const preview = previewOf(page);
    const secondary = preview.locator("s-button[data-variant=secondary]").first();
    await expect(secondary).toBeVisible();
    expect(await readStyle(secondary, "borderTopColor")).toBe(SECONDARY_BORDER);
    expect(await readStyle(secondary, "borderTopWidth")).toBe("1px");
    expect(await readStyle(secondary, "backgroundColor")).toBe("rgba(0, 0, 0, 0)");

    const pay = preview.getByRole("button", { name: "Pay now" });
    await expect(pay).toBeEnabled();
    expect(await pay.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(PRIMARY_FILL);
    expect(await pay.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
  });

  test("draws Cancel in the order action modal as a secondary button next to a primary Send report", async ({ page }) => {
    await page.goto("/gallery/order-action-runtime-fixture?state=open&width=desktop");
    const preview = previewOf(page);
    await expect(preview.getByTestId("action-modal")).toBeVisible();
    await expect(preview.locator("s-button[slot=secondary-actions]")).toHaveAttribute("data-variant", "secondary");
    await expect(preview.locator("s-button[slot=primary-action]")).toHaveAttribute("data-variant", "primary");
  });
});
