import { expect, test, type FrameLocator, type Locator, type Page } from "@playwright/test";

const TEMPLATE_PAGE = "/gallery/pos-order-items-action";
const MENU_ITEM_LABEL = "Send items for repair";
const OVERCOAT = "Wool overcoat, charcoal / M";
const BOOTS = "Leather ankle boots, tan / 42";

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

function sendButtonOf(preview: FrameLocator): Locator {
  return preview.locator("s-page > s-button[slot=secondary-actions]");
}

function lineOf(preview: FrameLocator, name: string): Locator {
  return preview.locator("s-switch", { hasText: name });
}

async function chooseAndSend(preview: FrameLocator, names: string[]): Promise<void> {
  await expect(lineOf(preview, names[0] ?? OVERCOAT)).toBeVisible();
  for (const name of names) await lineOf(preview, name).locator(".track").click();
  await preview.locator("s-text-area .control").fill("Zip is stuck");
  await sendButtonOf(preview).click();
}

test.describe("the gallery index", () => {
  test("lists the template in the POS group and opens it from its card", async ({ page }) => {
    await page.goto("/gallery");

    const card = page.getByRole("region", { name: "POS" }).getByRole("link", { name: /POS order items for repair/ });
    await expect(card).toContainText("Menu item and modal");
    await card.click();

    await expect(page).toHaveURL(/\/gallery\/pos-order-items-action/);
    await expect(page.getByRole("heading", { name: "POS order items for repair", level: 1 })).toBeVisible();
  });
});

test.describe("the POS order items page", () => {
  test("shows the menu item on the order screen beside the native actions", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const preview = previewOf(page);

    await expect(page.getByText("Approximate preview, not the POS app")).toBeVisible();
    await expect(preview.getByTestId("pos-order-screen")).toContainText("#1001");
    await expect(preview.getByTestId("pos-order-screen")).toContainText(OVERCOAT);
    await expect(preview.getByText("Refund")).toBeVisible();
    await expect(menuItemOf(preview)).toHaveText(MENU_ITEM_LABEL);
  });

  test("lists the order's lines, sends the chosen ones, toasts and closes", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=ready`);
    const preview = previewOf(page);

    await expect(preview.locator("s-page")).toHaveJSProperty("heading", MENU_ITEM_LABEL);
    await expect(preview.locator("s-switch")).toHaveCount(6);
    await expect(sendButtonOf(preview)).toHaveJSProperty("disabled", true);
    await chooseAndSend(preview, [OVERCOAT]);

    await expect(preview.getByRole("status")).toHaveText("1 item from order #1001 sent for repair");
    await expect(preview.getByTestId("pos-modal-sheet")).toHaveCount(0);
  });

  test("keeps the refused item selected with the app's reason and says what went through", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=some-refused`);
    const preview = previewOf(page);

    await chooseAndSend(preview, [OVERCOAT, BOOTS]);

    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "Some items weren’t accepted");
    await expect(preview.locator("s-banner")).toContainText("1 of 2 sent");
    await expect(lineOf(preview, OVERCOAT)).toHaveJSProperty("disabled", true);
    await expect(lineOf(preview, BOOTS)).toHaveJSProperty("checked", true);
    await expect(lineOf(preview, BOOTS)).toHaveJSProperty("error", "Not accepted: This brand’s repairs are paused until January");
    await expect(preview.getByTestId("pos-modal-sheet")).toHaveCount(1);
  });

  test("a failed request says it may have reached the app and offers to send it again", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=failed`);
    const preview = previewOf(page);

    await chooseAndSend(preview, [OVERCOAT]);

    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "The request didn’t finish");
    await expect(preview.locator("s-banner")).toContainText("It may have reached the app");
    await expect(sendButtonOf(preview)).toHaveText("Send again");
    await expect(lineOf(preview, OVERCOAT)).toHaveJSProperty("disabled", true);
  });

  test("a request that gets no answer says it did not finish after 10 seconds", async ({ page }) => {
    await page.clock.install();
    await page.goto(`${TEMPLATE_PAGE}?state=timed-out`);
    const preview = previewOf(page);
    await chooseAndSend(preview, [OVERCOAT]);
    await expect(sendButtonOf(preview)).toHaveJSProperty("loading", true);

    await page.clock.fastForward(10_000);

    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "The request didn’t finish");
    await expect(preview.locator("s-banner")).toContainText("The answer took too long");
  });

  test("shows nothing to repair, a load failure and the offline view", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=empty`);
    await expect(previewOf(page).locator("s-empty-state")).toHaveJSProperty("heading", "Nothing to repair");

    await page.goto(`${TEMPLATE_PAGE}?state=load-failed`);
    await expect(previewOf(page).locator("s-empty-state")).toHaveJSProperty("heading", "The order’s items didn’t load");

    await page.goto(`${TEMPLATE_PAGE}?state=offline&device=iphone&mode=light`);
    await expect(previewOf(page).getByTestId("pos-preview-host")).toHaveAttribute("data-device", "iphone");
    await expect(previewOf(page).locator("s-empty-state")).toHaveJSProperty("heading", "You’re offline");
    await expect(sendButtonOf(previewOf(page))).toHaveJSProperty("disabled", true);
  });

  test("the worst case lists every page of long-named lines", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=worst-case&device=iphone&mode=dark`);
    const preview = previewOf(page);

    await expect(preview.locator("s-switch")).toHaveCount(59);
  });

  test("the code panel names both targets and the notes say what the backend must do", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByText("pos.order-details.action.menu-item.render", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "ActionModal.tsx" }).click();
    await expect(page.getByText("pos.order-details.action.render", { exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Notes" })).toContainText("Idempotency-Key");
    await expect(page.getByRole("region", { name: "Notes" })).toContainText("This is not a return");

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `Build this extension from Polish's pos-order-items-action template: call get_template with name "pos-order-items-action" on the Polish MCP, then call start_here with surface "pos" and follow it.`,
    );
  });
});
