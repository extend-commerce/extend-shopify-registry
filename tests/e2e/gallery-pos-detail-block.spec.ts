import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const TEMPLATE_PAGE = "/gallery/pos-detail-block";
const LOAD_FAILED = "Loyalty details didn’t load. Check the connection, then try again.";
const REDEEM_FAILED = "The points weren’t redeemed. Check the balance, then try again.";
const STATES = [
  { key: "data", label: "Data" },
  { key: "below-minimum", label: "Below the minimum" },
  { key: "loading", label: "Loading" },
  { key: "empty", label: "Empty" },
  { key: "error", label: "Error" },
  { key: "redeem-refused", label: "Redeem refused" },
  { key: "worst-case", label: "Worst case" },
] as const;

// The device frame is taller than the default window. The confirm modal is fixed to the frame, so a click on it needs the whole frame in view.
test.use({ viewport: { width: 1280, height: 1200 } });

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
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

function secondaryActionOf(preview: FrameLocator) {
  return preview.locator("s-pos-block > s-button[slot=secondary-actions]");
}

test.describe("the gallery index", () => {
  test("lists the detail block under POS, with the kind of target it is made for", async ({ page }) => {
    await page.goto("/gallery");

    const posGroup = page.getByRole("region", { name: "POS" });
    await expect(posGroup.getByRole("link", { name: /POS detail screen block/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Admin" }).getByRole("link", { name: /POS detail screen block/ })).toHaveCount(0);
  });
});

test.describe("the POS detail block page", () => {
  test("shows the frame with the approximate label, the calibration line and the line under the preview", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByRole("heading", { name: "POS detail screen block", level: 1 })).toBeVisible();
    await expect(page.getByText("Approximate preview, not the POS app")).toBeVisible();
    await expect(page.getByText("Calibrated against a device: no")).toBeVisible();
    await expect(page.getByText(/This preview is approximate\. Shopify.s POS app draws these components natively/)).toBeVisible();
  });

  test("the state switch lists data, loading, empty, error and worst case, and keeps the choice in the address", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    for (const { label } of STATES) await expect(page.getByRole("button", { name: label, exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Empty", exact: true }).click();

    expect(new URL(page.url()).searchParams.get("state")).toBe("empty");
    await expect(previewOf(page).locator("s-text", { hasText: "Jordan Rivera has no loyalty points yet" })).toBeVisible();
  });

  test("the device switch changes the frame and the block keeps working on the phone", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    await page.getByRole("button", { name: "iPhone" }).click();

    await expect(page.getByTestId("pos-device-frame")).toHaveAttribute("data-device", "iphone");
    await expect(previewOf(page).getByText("1,280", { exact: true })).toBeVisible();
  });

  test("the block draws in the detail screen, with the heading Loyalty and one secondary action", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const preview = previewOf(page);

    await expect(preview.locator("s-pos-block")).toHaveJSProperty("heading", "Loyalty");
    await expect(secondaryActionOf(preview)).toHaveText("Redeem points");
    await expect(preview.getByTestId("pos-block-mount")).toBeVisible();
  });

  test("Redeem points opens the confirm modal, Cancel closes it and nothing changes", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const preview = previewOf(page);
    const modal = preview.locator("s-modal");
    await expect(modal).not.toHaveAttribute("data-open", "");

    await secondaryActionOf(preview).click();

    await expect(modal).toHaveAttribute("data-open", "");
    await expect(modal).toHaveJSProperty("heading", "Redeem 500 points");
    await expect(modal.locator("s-text")).toHaveText("This takes 500 points off Jordan Rivera’s balance of 1,280 points");
    await preview.locator("s-button", { hasText: "Cancel" }).click();
    await expect(modal).not.toHaveAttribute("data-open", "");
    await expect(preview.getByText("1,280", { exact: true })).toBeVisible();
  });

  test("confirming takes 500 points off, closes the modal and shows a toast that names the customer", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const preview = previewOf(page);

    await secondaryActionOf(preview).click();
    await preview.locator("s-modal s-button", { hasText: "Redeem 500 points" }).click();

    await expect(preview.getByRole("status")).toHaveText("500 points redeemed for Jordan Rivera");
    await expect(preview.getByText("780", { exact: true })).toBeVisible();
    await expect(preview.locator("s-modal")).not.toHaveAttribute("data-open", "");
  });

  test("when Shopify refuses the redeem, a critical line says so, the balance is unchanged and there is no toast", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=redeem-refused`);
    const preview = previewOf(page);

    await secondaryActionOf(preview).click();
    await preview.locator("s-modal s-button", { hasText: "Redeem 500 points" }).click();

    await expect(preview.getByText(REDEEM_FAILED, { exact: true })).toBeVisible();
    await expect(preview.getByText("1,280", { exact: true })).toBeVisible();
    await expect(preview.getByRole("status")).toHaveCount(0);
  });

  test("Try again in the error state loads the block again, and shows the error again while the request still fails", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=error`);
    const preview = previewOf(page);
    await expect(preview.getByText(LOAD_FAILED, { exact: true })).toBeVisible();

    await preview.locator("s-button", { hasText: "Try again" }).click();

    await expect(preview.getByText(LOAD_FAILED, { exact: true })).toBeVisible();
  });

  test("copy buttons put the agent prompt with surface pos, and the block file, on the clipboard", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `Build this extension from Polish's pos-detail-block template: call get_template with name "pos-detail-block" on the Polish MCP, then call start_here with surface "pos" and follow it.`,
    );

    await page.getByRole("button", { name: "Copy code" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("fetch(DIRECT_API_URL");
  });

  test("the code panel labels Block.tsx with its extension target and the config as not installed", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByRole("tab", { name: "Block.tsx" })).toBeVisible();
    await expect(page.getByText("pos.customer-details.block.render", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "shopify.extension.toml" }).click();
    await expect(page.getByText("Not installed: the CLI writes this file")).toBeVisible();
  });

  test("lists the rules it follows, and the notes with the other block screens", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByRole("region", { name: "Rules it follows" })).toContainText("POS-BLK-06");
    const notes = page.getByRole("region", { name: "Notes" });
    await expect(notes).toContainText("A block target allows 14 components only");
    await expect(notes).toContainText("pos.product-details.block.render");
    await expect(notes).toContainText("pos.register-details.block.render");
  });
});

for (const [device, mode] of [["ipad", "dark"], ["ipad", "light"], ["iphone", "dark"], ["iphone", "light"]] as const) {
  test.describe(`every state on ${device} in ${mode} mode`, () => {
    for (const { key, label } of STATES) {
      test(`${label} renders without a console error and shows its marker`, async ({ page }) => {
        const errors = watchConsoleErrors(page);
        await page.goto(`${TEMPLATE_PAGE}?state=${key}&device=${device}&mode=${mode}`);
        const preview = previewOf(page);
        const textOf = (text: string) => preview.getByText(text, { exact: true });

        if (key === "data") {
          await expect(textOf("Gold")).toBeVisible();
          await expect(textOf("1,280")).toBeVisible();
          await expect(secondaryActionOf(preview)).toHaveJSProperty("disabled", false);
        }
        if (key === "below-minimum") {
          await expect(textOf("Redeeming starts at 500 points")).toBeVisible();
          await expect(secondaryActionOf(preview)).toHaveJSProperty("disabled", true);
        }
        if (key === "loading") {
          await expect(textOf("Loading loyalty details")).toBeVisible();
          await expect(preview.locator("s-pos-block s-icon")).toHaveJSProperty("type", "clock");
          await expect(secondaryActionOf(preview)).toHaveCount(0);
        }
        if (key === "empty") {
          await expect(textOf("Jordan Rivera has no loyalty points yet")).toBeVisible();
          await expect(preview.locator("s-pos-block s-icon")).toHaveJSProperty("type", "info");
        }
        if (key === "error") {
          await expect(textOf(LOAD_FAILED)).toBeVisible();
          await expect(preview.locator("s-pos-block s-icon")).toHaveJSProperty("type", "alert-circle");
          await expect(preview.locator("s-button", { hasText: "Try again" })).toBeVisible();
        }
        if (key === "redeem-refused") await expect(textOf("1,280")).toBeVisible();
        if (key === "worst-case") {
          await expect(textOf("Platinum Plus Founding Circle Member")).toBeVisible();
          await expect(textOf("123,456,789")).toBeVisible();
          await expect(preview.locator("s-pos-block")).toHaveJSProperty("heading", "Loyalty program status for this customer");
        }
        expect(errors).toEqual([]);
      });
    }
  });
}
