import { expect, test, type FrameLocator, type Locator, type Page } from "@playwright/test";

const TEMPLATE_PAGE = "/gallery/pos-cart-line-action";
const MENU_ITEM_LABEL = "Apply item discount";

test.use({ viewport: { width: 1280, height: 1500 } });

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

function previewOf(page: Page): FrameLocator {
  return page.frameLocator("[data-testid=preview-iframe]");
}

function menuItemOf(preview: FrameLocator): Locator {
  return preview.getByTestId("pos-menu-item-mount").locator("s-button");
}

function applyButtonOf(preview: FrameLocator): Locator {
  return preview.locator("s-page > s-button[slot=secondary-actions]");
}

async function fillDiscount(preview: FrameLocator, amount: string, reason = "Staff"): Promise<void> {
  await preview.locator("s-number-field .control").fill(amount);
  await preview.locator("s-choice", { hasText: reason }).click();
}

test.describe("the gallery index", () => {
  test("lists the template in the POS group and opens it from its card", async ({ page }) => {
    await page.goto("/gallery");

    const card = page.getByRole("region", { name: "POS" }).getByRole("link", { name: /POS cart line discount/ });
    await expect(card).toContainText("Menu item and modal");
    await card.click();

    await expect(page).toHaveURL(/\/gallery\/pos-cart-line-action/);
    await expect(page.getByRole("heading", { name: "POS cart line discount", level: 1 })).toBeVisible();
  });
});

test.describe("the POS cart line discount page", () => {
  test("shows the menu item on the cart line screen", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const preview = previewOf(page);

    await expect(page.getByText("Approximate preview, not the POS app")).toBeVisible();
    await expect(preview.getByTestId("pos-cart-line-screen")).toContainText("Blue sweater, large");
    await expect(preview.getByText("Edit quantity")).toBeVisible();
    await expect(menuItemOf(preview)).toHaveText(MENU_ITEM_LABEL);
  });

  test("opens the modal with the price, applies the discount, toasts and closes", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=ready`);
    const preview = previewOf(page);

    await expect(preview.locator("s-page")).toHaveJSProperty("heading", MENU_ITEM_LABEL);
    await expect(preview.locator("s-page")).toContainText("$48.00 each, $96.00 for 2");
    await fillDiscount(preview, "10");
    await expect(preview.locator("s-page")).toContainText("$43.20 each after the discount, $86.40 for 2");
    await applyButtonOf(preview).click();

    await expect(preview.getByRole("status")).toHaveText("10% discount applied to Blue sweater, large");
    await expect(preview.getByTestId("pos-modal-sheet")).toHaveCount(0);
    await expect(menuItemOf(preview)).toHaveText(MENU_ITEM_LABEL);
  });

  test("names an invalid amount and keeps the discount off the line", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=invalid`);
    const preview = previewOf(page);

    await preview.locator("s-number-field .control").fill("0");
    await expect(preview.locator("s-number-field")).toHaveJSProperty("error", "Enter a number above 0");
    await expect(applyButtonOf(preview)).toHaveJSProperty("disabled", true);
  });

  test("says a gift card cannot be discounted", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=ineligible`);
    const preview = previewOf(page);

    await expect(preview.getByTestId("pos-cart-line-screen")).toContainText("Gift card");
    await expect(preview.locator("s-page")).toContainText("Gift cards can’t be discounted");
    await expect(applyButtonOf(preview)).toHaveJSProperty("disabled", true);
  });

  test("a failed discount says it did not finish and stays open", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=failed`);
    const preview = previewOf(page);

    await fillDiscount(preview, "10");
    await applyButtonOf(preview).click();

    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "Discount didn’t finish");
    await expect(preview.locator("s-banner")).toContainText("The cart is locked");
    await expect(preview.getByTestId("pos-modal-sheet")).toHaveCount(1);
  });

  test("keeps the modal open when the discount lands and the reason does not", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=reason-failed`);
    const preview = previewOf(page);

    await fillDiscount(preview, "10");
    await applyButtonOf(preview).click();

    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "Discount applied, reason didn’t save");
    await expect(preview.getByTestId("pos-modal-sheet")).toHaveCount(1);
  });

  test("a discount that gets no answer says it did not finish", async ({ page }) => {
    await page.clock.install();
    await page.goto(`${TEMPLATE_PAGE}?state=timed-out`);
    const preview = previewOf(page);
    await fillDiscount(preview, "10");
    await applyButtonOf(preview).click();
    await expect(applyButtonOf(preview)).toHaveJSProperty("loading", true);

    await page.clock.fastForward(10_000);

    await expect(preview.locator("s-banner")).toContainText("The cart took too long to answer");
    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "Discount didn’t finish");
  });

  test("shows the offline empty state on an iPhone in light mode", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=offline&device=iphone&mode=light`);
    const preview = previewOf(page);

    await expect(preview.getByTestId("pos-preview-host")).toHaveAttribute("data-device", "iphone");
    await expect(preview.getByTestId("pos-preview-host")).toHaveAttribute("data-mode", "light");
    await expect(preview.locator("s-empty-state")).toHaveJSProperty("heading", "You’re offline");
    await expect(applyButtonOf(preview)).toHaveJSProperty("disabled", true);
  });

  test("the code panel names both targets and the notes name the cart calls", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByText("pos.cart.line-item-details.action.menu-item.render", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "ActionModal.tsx" }).click();
    await expect(page.getByText("pos.cart.line-item-details.action.render", { exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Notes" })).toContainText("setLineItemDiscount");
    await expect(page.getByRole("region", { name: "Notes" })).toContainText("FixedAmount is per unit");

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `Build this extension from Polish's pos-cart-line-action template: call get_template with name "pos-cart-line-action" on the Polish MCP, then call start_here with surface "pos" and follow it.`,
    );
  });
});
