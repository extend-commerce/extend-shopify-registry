import { expect, test, type Page } from "@playwright/test";

// The throwaway test extension in tests/fixtures/pos-extension runs from its unmodified source in the preview
// route. The POS pages do not load polaris-2.js, so these tests need no network.
const FIXTURE_PAGE = "/gallery/pos-runtime-fixture";

function watchConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

function previewOf(page: Page) {
  return page.frameLocator("[data-testid=preview-iframe]");
}

async function openModal(page: Page) {
  const preview = previewOf(page);
  await preview.locator("s-tile").click();
  await expect(preview.locator("s-page")).toBeVisible();
  return preview;
}

test("the frame says the preview is approximate and uncalibrated, around a tile from the unmodified source", async ({ page }) => {
  const errors = watchConsoleErrors(page);
  await page.goto(FIXTURE_PAGE);
  await expect(page.getByText("Approximate preview, not the POS app")).toBeVisible();
  await expect(page.getByText("Calibrated against a device: no")).toBeVisible();
  const tile = previewOf(page).locator("s-tile");
  await expect(tile).toHaveJSProperty("heading", "Loyalty points");
  await expect(tile).toHaveJSProperty("subheading", "2 items in cart");
  expect(errors).toEqual([]);
});

test("tapping the tile opens the modal sheet and the close control closes it", async ({ page }) => {
  await page.goto(FIXTURE_PAGE);
  const preview = await openModal(page);
  await expect(preview.getByTestId("pos-modal-sheet")).toBeVisible();
  await preview.locator("s-page").locator("button.close").click();
  await expect(preview.getByTestId("pos-modal-sheet")).toHaveCount(0);
});

test("the device switch changes the frame and what isTablet answers", async ({ page }) => {
  await page.goto(`${FIXTURE_PAGE}?device=ipad`);
  const frame = page.getByTestId("pos-device-frame");
  await expect(frame).toHaveAttribute("data-screen-width", "1080");
  const tabletAnswer = () => page.frames()[1].evaluate(() => Object.getOwnPropertyDescriptor(window, "shopify")?.value.device.isTablet());
  await expect.poll(tabletAnswer).toBe(true);

  await page.getByRole("button", { name: "iPhone" }).click();
  await expect(frame).toHaveAttribute("data-device", "iphone");
  await expect(frame).toHaveAttribute("data-screen-width", "393");
  await expect.poll(tabletAnswer).toBe(false);
  expect(new URL(page.url()).searchParams.get("device")).toBe("iphone");
});

test("the modal answers its Direct API fetch from a fixture and shows a toast", async ({ page }) => {
  const errors = watchConsoleErrors(page);
  await page.goto(FIXTURE_PAGE);
  const preview = await openModal(page);
  await preview.locator("s-button", { hasText: "Check points" }).click();
  await expect(preview.locator("s-page s-text").first()).toHaveText("Alex Example has 1280 points");
  await expect(preview.getByRole("status")).toHaveText("Loaded points for Alex Example");
  expect(errors).toEqual([]);
});

test("a button with a command opens the confirm modal", async ({ page }) => {
  await page.goto(FIXTURE_PAGE);
  const preview = await openModal(page);
  await preview.locator("s-button", { hasText: "Reset points" }).first().click();
  await expect(preview.locator("s-modal")).toHaveAttribute("data-open", "");
  await preview.locator("s-modal s-button", { hasText: "Keep points" }).click();
  await expect(preview.locator("s-modal")).not.toHaveAttribute("data-open", "");
});

test("navigation draws the second screen over the first and back removes it", async ({ page }) => {
  await page.goto(FIXTURE_PAGE);
  const preview = await openModal(page);
  const layers = preview.locator(".screen-layer");
  await preview.locator("s-button", { hasText: "Check points" }).click();
  await expect(preview.locator("s-page s-text").first()).toContainText("Alex Example");
  await preview.locator("s-button", { hasText: "Show tier details" }).click();
  await expect(layers).toHaveCount(2);
  await expect(layers.last().locator("s-page")).toHaveJSProperty("heading", "Tier details");
  await expect(layers.last().locator("s-page s-text").first()).toHaveText("Alex Example is on the Silver tier.");
  await layers.last().locator("s-button", { hasText: "Back" }).click();
  await expect(layers).toHaveCount(1);
  await expect(layers.last().locator("s-page")).toHaveJSProperty("heading", "Loyalty points");
});

for (const [state, message] of [
  ["failed", "The points service is down"],
  ["offline", "the preview is set to offline"],
] as const) {
  test(`the ${state} state shows the extension's error banner`, async ({ page }) => {
    await page.goto(`${FIXTURE_PAGE}?state=${state}`);
    const preview = await openModal(page);
    await preview.locator("s-button", { hasText: "Check points" }).click();
    await expect(preview.locator("s-banner")).toContainText(message);
  });
}

test("the preview starts in dark mode and the mode switch repaints it in light", async ({ page }) => {
  await page.goto(FIXTURE_PAGE);
  const frame = page.getByTestId("pos-device-frame");
  const host = previewOf(page).getByTestId("pos-preview-host");
  const readSurface = () => host.evaluate((element) => getComputedStyle(element).getPropertyValue("--pos-color-surface"));
  await expect(frame).toHaveAttribute("data-mode", "dark");
  await expect(host).toHaveAttribute("data-mode", "dark");
  await expect.poll(readSurface).toBe("#191b1f");

  await page.getByRole("button", { name: "Light" }).click();
  await expect(frame).toHaveAttribute("data-mode", "light");
  await expect(host).toHaveAttribute("data-mode", "light");
  await expect.poll(readSurface).toBe("#fcfcfd");
  expect(new URL(page.url()).searchParams.get("mode")).toBe("light");
});

test("the iPad modal is a centred card whose page pads its content by 16 points", async ({ page }) => {
  await page.goto(`${FIXTURE_PAGE}?device=ipad`);
  const preview = await openModal(page);
  const sheet = preview.locator(".sheet");
  const measureSheet = () => sheet.evaluate((element) => ({ width: element.getBoundingClientRect().width, left: element.getBoundingClientRect().left, viewport: window.innerWidth }));
  const { width, left, viewport } = await measureSheet();
  expect(width).toBe(705);
  expect(left).toBeCloseTo((viewport - width) / 2, 0);

  const padding = await preview.locator("s-page").evaluate((element) => {
    const content = element.shadowRoot?.querySelector(".content");
    return content ? getComputedStyle(content).padding : null;
  });
  expect(padding).toBe("16px");
  await expect(preview.locator("s-page")).toHaveAttribute("data-tablet", "");
});

test("on an iPhone the modal fills the screen and its title stays beside the close control", async ({ page }) => {
  await page.goto(`${FIXTURE_PAGE}?device=iphone`);
  const preview = await openModal(page);
  const { width, viewport } = await preview.locator(".sheet").evaluate((element) => ({ width: element.getBoundingClientRect().width, viewport: window.innerWidth }));
  expect(width).toBe(viewport);
  await expect(preview.locator("s-page")).not.toHaveAttribute("data-tablet", "");
});

test("the home grid draws the rail, the cart column and the page dots on an iPad", async ({ page }) => {
  await page.goto(`${FIXTURE_PAGE}?device=ipad`);
  const preview = previewOf(page);
  await expect(preview.locator(".rail")).toBeVisible();
  await expect(preview.locator(".cart")).toBeVisible();
  await expect(preview.locator(".checkout")).toContainText("Checkout");
  await expect(preview.locator(".page-dot")).toHaveCount(3);
  const cartWidth = await preview.locator(".cart").evaluate((element) => element.getBoundingClientRect().width);
  expect(cartWidth).toBe(406);
});
