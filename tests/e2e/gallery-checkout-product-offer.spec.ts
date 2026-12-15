import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const TEMPLATE_PAGE = "/gallery/checkout-product-offer";
const WIDTHS = ["desktop", "mobile"] as const;
const SCREENSHOT_DIRECTORY = process.env.POLISH_E2E_SCREENSHOTS;
const STATES = [
  { key: "offers", label: "Two offers" },
  { key: "one-in-cart", label: "One already in the cart" },
  { key: "loading", label: "Loading" },
  { key: "nothing-to-offer", label: "Nothing to offer" },
  { key: "load-fails", label: "Offer did not load" },
  { key: "adding", label: "Adding" },
  { key: "add-fails", label: "Add fails" },
  { key: "add-late", label: "Add answers after 10 seconds" },
  { key: "not-allowed", label: "Instructions say no" },
  { key: "worst-case", label: "Worst case" },
] as const;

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

function pageUrl(query: { state?: string; width?: string } = {}): string {
  return `${TEMPLATE_PAGE}?${new URLSearchParams(query)}`;
}

async function expectNoSideScroll(page: Page): Promise<void> {
  const overflow = await page.frames()[1].evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

// A long title must not push the Add button out of the page: the frame clips it, so the side scroll check cannot see it.
async function expectAddButtonsInsideTheFrame(page: Page): Promise<void> {
  const rightEdges = await page.frames()[1].evaluate(() => {
    const frameRight = document.documentElement.clientWidth;
    return [...document.querySelectorAll("s-button")].map((button) => frameRight - button.getBoundingClientRect().right);
  });
  for (const distance of rightEdges) expect(distance).toBeGreaterThanOrEqual(0);
}

async function takeScreenshot(page: Page, state: string, width: string): Promise<void> {
  if (SCREENSHOT_DIRECTORY) await page.getByTestId("extension-frame").screenshot({ path: `${SCREENSHOT_DIRECTORY}/checkout-product-offer-${state}-${width}.png` });
}

test.describe("the gallery index", () => {
  test("lists the product offer under Checkout", async ({ page }) => {
    await page.goto("/gallery");

    await expect(page.getByRole("region", { name: "Checkout" }).getByRole("link", { name: /Checkout product offer/ })).toBeVisible();
  });
});

test.describe("the product offer page", () => {
  test("lists every state and keeps the choice in the address", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    for (const { label } of STATES) await expect(page.getByRole("button", { name: label, exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Nothing to offer", exact: true }).click();

    expect(new URL(page.url()).searchParams.get("state")).toBe("nothing-to-offer");
  });

  test("shows the code with its extension target, the notes and the rules", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByRole("tab", { name: "ProductOffer.tsx" })).toBeVisible();
    await expect(page.getByText("purchase.checkout.block.render", { exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Notes" })).toContainText("cannot offer a third product");
    await expect(page.getByRole("region", { name: "Rules it follows" })).toBeVisible();
  });
});

for (const width of WIDTHS) {
  test.describe(`${width} width`, () => {
    test("pressing Add puts the line in the order summary, takes the offer away and shows no banner", async ({ page }) => {
      const errors = watchConsoleErrors(page);
      await page.goto(pageUrl({ width }));
      const preview = previewOf(page);
      await expect(preview.getByText("Beeswax wrap, large")).toBeVisible();
      if (width === "mobile") await preview.getByRole("button", { name: /Show order summary/ }).click();
      await expect(preview.getByTestId("summary-line")).toHaveCount(3);

      await preview.getByRole("button", { name: "Add Beeswax wrap, large to your order" }).click();

      await expect(preview.getByTestId("summary-line")).toHaveCount(4);
      await expect(preview.getByText("Beeswax wrap, large", { exact: true })).toHaveCount(1);
      await expect(preview.getByText("Stoneware pour-over set")).toBeVisible();
      await expect(preview.locator("s-banner")).toHaveCount(0);
      await expectNoSideScroll(page);
      expect(errors).toEqual([]);
    });

    test("when the cart refuses the add, a critical line says what to do and the offer stays", async ({ page }) => {
      await page.goto(pageUrl({ state: "add-fails", width }));
      const preview = previewOf(page);

      await preview.getByRole("button", { name: "Add Beeswax wrap, large to your order" }).click();

      await expect(preview.getByText("We couldn’t add Beeswax wrap, large. Try again, or continue without it.")).toBeVisible();
      await expect(preview.getByText("Inventory check failed")).toHaveCount(0);
      await expect(preview.getByText("Beeswax wrap, large", { exact: true })).toBeVisible();
      await takeScreenshot(page, "add-fails-pressed", width);
    });

    test("when the add answers after 10 seconds, it says it cannot tell whether it went through", async ({ page }) => {
      test.setTimeout(40_000);
      await page.goto(pageUrl({ state: "add-late", width }));
      const preview = previewOf(page);

      await preview.getByRole("button", { name: "Add Beeswax wrap, large to your order" }).click();

      await expect(preview.getByText(/taking too long, so we can’t say whether it was added/)).toBeVisible({ timeout: 15_000 });
      await takeScreenshot(page, "add-late-pressed", width);
    });

    for (const { key, label } of STATES) {
      test(`${label} renders without a console error or sideways scroll`, async ({ page }) => {
        const errors = watchConsoleErrors(page);
        await page.goto(pageUrl({ state: key, width }));
        const preview = previewOf(page);

        if (key === "offers" || key === "adding" || key === "add-fails" || key === "add-late") {
          await expect(preview.getByText("You might also like")).toBeVisible();
          await expect(preview.locator("s-button")).toHaveCount(2);
        }
        if (key === "one-in-cart") {
          await expect(preview.getByText("Stoneware pour-over set")).toBeVisible();
          await expect(preview.getByRole("button", { name: "Add Beeswax wrap, large to your order" })).toHaveCount(0);
          await expect(preview.locator("s-button")).toHaveCount(1);
        }
        if (key === "loading") await expect(preview.locator("s-skeleton-paragraph").first()).toBeVisible();
        if (key === "nothing-to-offer" || key === "load-fails" || key === "not-allowed") {
          await expect(preview.getByTestId("extension-mount")).toBeAttached();
          await expect(preview.locator("s-skeleton-paragraph")).toHaveCount(0);
          await expect(preview.getByText("You might also like")).toHaveCount(0);
          await expect(preview.locator("s-button")).toHaveCount(0);
        }
        if (key === "worst-case") {
          await expect(preview.getByText(/Supercalifragilisticexpialidocious/)).toBeVisible();
          await expect(preview.locator("s-button")).toHaveCount(2);
          await expectAddButtonsInsideTheFrame(page);
        }
        await expectNoSideScroll(page);
        await takeScreenshot(page, key, width);
        expect(errors).toEqual([]);
      });
    }
  });
}
