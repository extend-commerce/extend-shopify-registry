import fs from "node:fs";
import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const TEMPLATE_PAGE = "/gallery/pos-smart-grid-tile";
const STATES = [
  { key: "ready", label: "Ready" },
  { key: "disabled", label: "Disabled with reason" },
  { key: "item-count", label: "With item count" },
  { key: "modal-open", label: "Modal open" },
  { key: "applying", label: "Applying" },
  { key: "applied", label: "Applied" },
  { key: "failed", label: "Apply fails" },
  { key: "worst-case", label: "Worst case" },
] as const;
const APPLY_BUTTON = "Apply 10% discount";

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

function watchConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  let documentHtml = "";
  page.on("response", async (response) => {
    if (response.request().resourceType() === "document") documentHtml = await response.text().catch(() => "");
  });
  page.on("console", async (message) => {
    if (message.type() === "error" && message.text().includes("Hydration")) {
      const dom = await page.evaluate(() => document.querySelector('[aria-label="Rules it follows"]')?.outerHTML.slice(0, 400));
      const at = documentHtml.indexOf("Rules it follows");
      fs.writeFileSync(`/tmp/flake-${Date.now()}.json`, JSON.stringify({ url: page.url(), dom, at, html: documentHtml.slice(at - 100, at + 600), length: documentHtml.length, full: message.text().slice(0, 300) }));
    }
  });
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`${message.location().url} :: ${message.text().slice(0, 120)}`);
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

function previewOf(page: Page): FrameLocator {
  return page.frameLocator("[data-testid=preview-iframe]");
}

test.describe("the gallery index", () => {
  test("shows an Admin group and a POS group, and the POS card says what the template is made of", async ({ page }) => {
    await page.goto("/gallery");

    await expect(page.getByRole("heading", { name: "Admin", level: 2 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "POS", level: 2 })).toBeVisible();
    const posGroup = page.getByRole("region", { name: "POS" });
    await expect(posGroup.getByRole("link", { name: /POS smart grid tile and modal/ })).toContainText("Tile and modal");
    await expect(page.getByRole("region", { name: "Admin" }).getByRole("link", { name: /List page/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Admin" }).getByRole("link", { name: /POS smart grid tile/ })).toHaveCount(0);
  });

  test("opens the POS template from its card", async ({ page }) => {
    await page.goto("/gallery");

    await page.getByRole("link", { name: /POS smart grid tile and modal/ }).click();

    await expect(page).toHaveURL(/\/gallery\/pos-smart-grid-tile/);
    await expect(page.getByRole("heading", { name: "POS smart grid tile and modal", level: 1 })).toBeVisible();
  });
});

test.describe("the POS template page", () => {
  test("shows the frame with the approximate label, the calibration line and the line under the preview", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByText("Approximate preview, not the POS app")).toBeVisible();
    await expect(page.getByText("Calibrated against a device: no")).toBeVisible();
    await expect(page.getByText(/This preview is approximate\. Shopify.s POS app draws these components natively/)).toBeVisible();
    await expect(page.getByTestId("pos-device-frame")).toHaveAttribute("data-device", "ipad");
  });

  test("the device switch changes the frame and keeps the choice in the address", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const frame = page.getByTestId("pos-device-frame");
    await expect(frame).toHaveAttribute("data-screen-width", "1080");

    await page.getByRole("button", { name: "iPhone" }).click();

    await expect(frame).toHaveAttribute("data-device", "iphone");
    await expect(frame).toHaveAttribute("data-screen-width", "393");
    expect(new URL(page.url()).searchParams.get("device")).toBe("iphone");
    await expect(previewOf(page).locator("s-tile")).toHaveJSProperty("heading", "Apply loyalty discount");
  });

  test("the mode switch changes the frame between dark and light and keeps the choice in the address", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const frame = page.getByTestId("pos-device-frame");
    await expect(frame).toHaveAttribute("data-mode", "dark");

    await page.getByRole("button", { name: "Light" }).click();

    await expect(frame).toHaveAttribute("data-mode", "light");
    expect(new URL(page.url()).searchParams.get("mode")).toBe("light");
    await expect(previewOf(page).locator("s-tile")).toHaveJSProperty("heading", "Apply loyalty discount");
  });

  test("opens on the device and state in the address", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=disabled&device=iphone`);

    await expect(page.getByTestId("pos-device-frame")).toHaveAttribute("data-device", "iphone");
    await expect(previewOf(page).locator("s-tile")).toHaveJSProperty("disabled", true);
  });

  test("tapping the tile opens the modal, and the close control closes it", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const preview = previewOf(page);

    await preview.locator("s-tile").click();

    await expect(preview.locator("s-page")).toHaveJSProperty("heading", "Loyalty discount");
    await preview.locator("s-page").locator("button.close").click();
    await expect(preview.getByTestId("pos-modal-sheet")).toHaveCount(0);
  });

  test("applying the discount shows a toast that names what changed and updates the tile at once", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const preview = previewOf(page);
    await expect(preview.locator("s-tile")).toHaveJSProperty("subheading", "Cart subtotal $120.00");

    await preview.locator("s-tile").click();
    await preview.locator("s-button", { hasText: APPLY_BUTTON }).click();

    await expect(preview.getByRole("status")).toHaveText("10% loyalty discount applied to the cart");
    await expect(preview.locator("s-page s-text")).toHaveText("The 10% loyalty discount is on this cart");
    await expect(preview.locator("s-button", { hasText: APPLY_BUTTON })).toHaveJSProperty("disabled", true);
    await expect(preview.locator("s-tile")).toHaveJSProperty("subheading", "Already on this cart");
    await expect(preview.locator("s-tile")).toHaveJSProperty("disabled", true);
  });

  test("copy buttons put the agent prompt with surface pos, and the file shown, on the clipboard", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `Build this extension from Polish's pos-smart-grid-tile template: call get_template with name "pos-smart-grid-tile" on the Polish MCP, then call start_here with surface "pos" and follow it.`,
    );

    await page.getByRole("tab", { name: "Modal.tsx" }).click();
    await page.getByRole("button", { name: "Copy code" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("export default async () => {");
  });

  test("the code panel labels each file with its extension target, and the config as not installed", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByRole("tab", { name: "Tile.tsx" })).toBeVisible();
    await expect(page.getByText("pos.home.tile.render", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "Modal.tsx" }).click();
    await expect(page.getByText("pos.home.modal.render", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "en.default.json" }).click();
    await expect(page.getByText("~/extensions/pos-smart-grid-tile/locales/en.default.json")).toBeVisible();
    await page.getByRole("tab", { name: "shopify.extension.toml" }).click();
    await expect(page.getByText("Not installed: the CLI writes this file")).toBeVisible();
  });

  test("lists the rules it follows with their POS IDs, and its notes", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByRole("region", { name: "Rules it follows" })).toContainText("POS-TIL-05");
    await expect(page.getByRole("region", { name: "Notes" })).toContainText("One tile per extension");
  });
});

for (const [device, mode] of [["ipad", "dark"], ["ipad", "light"], ["iphone", "dark"], ["iphone", "light"]] as const) {
  test.describe(`every state on ${device} in ${mode} mode`, () => {
    for (const { key, label } of STATES) {
      test(`${label} renders without a console error and shows its marker`, async ({ page }) => {
        const errors = watchConsoleErrors(page);
        await page.goto(`${TEMPLATE_PAGE}?state=${key}&device=${device}&mode=${mode}`);
        const preview = previewOf(page);
        const tile = preview.locator("s-tile");
        const applyButton = preview.locator("s-button", { hasText: APPLY_BUTTON });

        if (key === "ready") {
          await expect(tile).toHaveJSProperty("disabled", false);
          await expect(tile).toHaveJSProperty("subheading", "Cart subtotal $120.00");
        }
        if (key === "disabled") {
          await expect(tile).toHaveJSProperty("disabled", true);
          await expect(tile).toHaveJSProperty("subheading", "Add $20.00 more to apply");
        }
        if (key === "item-count") await expect(tile).toHaveJSProperty("itemCount", 4);
        if (key === "modal-open") {
          await expect(preview.locator("s-page")).toHaveJSProperty("heading", "Loyalty discount");
          await expect(preview.locator("s-page s-text")).toHaveText("This takes 10% off the whole cart. The cart subtotal is $120.00.");
        }
        if (key === "applying") {
          await applyButton.click();
          await expect(applyButton).toHaveJSProperty("loading", true);
        }
        if (key === "applied") {
          await expect(preview.locator("s-page s-text")).toHaveText("The 10% loyalty discount is on this cart");
          await expect(applyButton).toHaveJSProperty("disabled", true);
        }
        if (key === "failed") {
          await applyButton.click();
          await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "The discount wasn’t applied");
        }
        if (key === "worst-case") {
          await expect(tile).toHaveJSProperty("itemCount", 120);
          await expect(tile).toHaveJSProperty("heading", "Apply the loyalty discount for returning customers with a membership");
        }
        expect(errors).toEqual([]);
      });
    }
  });
}
