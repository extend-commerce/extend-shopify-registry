import { expect, test, type FrameLocator, type Locator, type Page } from "@playwright/test";

const TEMPLATE_PAGE = "/gallery/pos-action-menu-item";
const MENU_ITEM_LABEL = "Update loyalty tier";
const STATES = [
  "menu-item",
  "loading",
  "ready",
  "saving",
  "done",
  "failed",
  "denied",
  "changed",
  "load-failed",
  "offline",
  "worst-case",
  "worst-case-menu-item",
] as const;
type StateKey = (typeof STATES)[number];
const TIER_LABELS = { bronze: "Bronze", silver: "Silver", gold: "Gold", platinum: "Platinum" } as const;

// The tier choices sit low in the device frame. A tall window keeps them on screen, so a tap needs no scrolling of the page around the frame.
test.use({ viewport: { width: 1280, height: 1500 } });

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

function menuItemOf(preview: FrameLocator): Locator {
  return preview.getByTestId("pos-menu-item-mount").locator("s-button");
}

// The save button sits in the page's secondary-actions slot, whatever the translation says.
function saveButtonOf(preview: FrameLocator): Locator {
  return preview.locator("s-page > s-button[slot=secondary-actions]");
}

async function chooseTier(preview: FrameLocator, tier: keyof typeof TIER_LABELS): Promise<void> {
  await preview.locator("s-choice", { hasText: TIER_LABELS[tier] }).click();
}

async function saveNewTier(preview: FrameLocator, tier: keyof typeof TIER_LABELS = "gold"): Promise<void> {
  await expect(preview.locator("s-choice-list")).toBeVisible();
  await chooseTier(preview, tier);
  await saveButtonOf(preview).click();
}

/**
 * Records the body of every Direct API request the extension sends from now on, so a test can read what Shopify would
 * have received. Call it once something of the extension is on screen: the preview installs its own fetch as it starts.
 */
async function recordRequests(page: Page): Promise<() => Promise<string[]>> {
  const frame = page.frames().find((candidate) => candidate.url().includes("/preview"));
  if (!frame) throw new Error("The preview frame is not on the page");
  await frame.evaluate(() => {
    const bodies: string[] = [];
    const originalFetch = window.fetch;
    Reflect.set(window, "recordedBodies", bodies);
    window.fetch = (input, init) => {
      bodies.push(typeof init?.body === "string" ? init.body : "");
      return originalFetch(input, init);
    };
  });
  return () => frame.evaluate(() => Array.from(Reflect.get(window, "recordedBodies")));
}

test.describe("the gallery index", () => {
  test("lists the template in the POS group with what it is made of, and opens it from its card", async ({ page }) => {
    await page.goto("/gallery");

    const card = page.getByRole("region", { name: "POS" }).getByRole("link", { name: /POS action menu item and modal/ });
    await expect(card).toContainText("Menu item and modal");
    await card.click();

    await expect(page).toHaveURL(/\/gallery\/pos-action-menu-item/);
    await expect(page.getByRole("heading", { name: "POS action menu item and modal", level: 1 })).toBeVisible();
  });
});

test.describe("the POS action menu item page", () => {
  test("shows the menu item on the customer screen inside the approximate-preview frame", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByText("Approximate preview, not the POS app")).toBeVisible();
    await expect(page.getByText("Calibrated against a device: no")).toBeVisible();
    await expect(menuItemOf(previewOf(page))).toHaveText(MENU_ITEM_LABEL);
  });

  test("tapping the menu item opens the modal on the current tier, and the close control closes it", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const preview = previewOf(page);

    await menuItemOf(preview).click();

    await expect(preview.locator("s-page")).toHaveJSProperty("heading", MENU_ITEM_LABEL);
    await expect(preview.locator("s-page s-text")).toHaveText("Jordan Rivera is on the Silver tier");
    await preview.locator("s-page").locator("button.close").click();
    await expect(preview.getByTestId("pos-modal-sheet")).toHaveCount(0);
  });

  test("asks Shopify for the customer by the global id the customer API's id makes", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=menu-item`);
    await expect(menuItemOf(previewOf(page))).toBeVisible();
    const readBodies = await recordRequests(page);

    await menuItemOf(previewOf(page)).click();
    await expect(previewOf(page).locator("s-choice-list")).toBeVisible();

    const [query] = await readBodies();
    expect(JSON.parse(query)).toMatchObject({ variables: { id: "gid://shopify/Customer/1001", namespace: "custom", key: "loyalty_tier" } });
    expect(query).toContain("query LoyaltyTier");
  });

  test("saves only when a different tier is chosen", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=ready`);
    const preview = previewOf(page);
    await expect(preview.locator("s-choice-list")).toBeVisible();
    await expect(saveButtonOf(preview)).toHaveJSProperty("disabled", true);

    await chooseTier(preview, "gold");
    await expect(saveButtonOf(preview)).toHaveJSProperty("disabled", false);

    await chooseTier(preview, "silver");
    await expect(saveButtonOf(preview)).toHaveJSProperty("disabled", true);
  });

  test("sends the mutation with the customer, the metafield and the chosen tier, then toasts and closes", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=done`);
    const preview = previewOf(page);
    await expect(preview.locator("s-choice-list")).toBeVisible();
    const readBodies = await recordRequests(page);

    await saveNewTier(preview, "platinum");

    await expect(preview.getByRole("status")).toHaveText("Loyalty tier updated to Platinum for Jordan Rivera");
    await expect(preview.getByTestId("pos-modal-sheet")).toHaveCount(0);
    await expect(menuItemOf(preview)).toHaveText(MENU_ITEM_LABEL);
    const mutation = (await readBodies()).find((body) => body.includes("mutation SetLoyaltyTier"));
    expect(JSON.parse(mutation ?? "{}")).toMatchObject({
      variables: { metafields: [{ ownerId: "gid://shopify/Customer/1001", namespace: "custom", key: "loyalty_tier", type: "single_line_text_field", value: "platinum" }] },
    });
  });

  test("a load that gets no answer turns into the failed view after 10 seconds, instead of a spinner with no end", async ({ page }) => {
    await page.clock.install();
    await page.goto(`${TEMPLATE_PAGE}?state=loading`);
    const preview = previewOf(page);
    await expect(preview.locator("s-spinner")).toHaveCount(1);

    await page.clock.fastForward(10_000);

    await expect(preview.locator("s-empty-state")).toHaveJSProperty("subheading", "Check the connection and try again. Details: Shopify took too long to answer");
  });

  test("a refused save shows the banner, keeps the form and clears the banner when staff change the tier", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=failed`);
    const preview = previewOf(page);

    await saveNewTier(preview);

    await expect(preview.locator("s-banner")).toHaveJSProperty("tone", "critical");
    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "Loyalty tier update didn’t finish");
    await expect(preview.locator("s-banner")).toContainText("Try saving again. Details: The metafield value is not valid for this shop.");
    await expect(preview.getByRole("status")).toHaveCount(0);
    await expect(saveButtonOf(preview)).toHaveJSProperty("loading", false);
    await chooseTier(preview, "bronze");
    await expect(preview.locator("s-banner")).toHaveCount(0);
  });

  test("a request Shopify answers with GraphQL errors shows the banner with Shopify's message", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=denied`);
    const preview = previewOf(page);

    await saveNewTier(preview);

    await expect(preview.locator("s-banner")).toContainText("Details: Access denied for metafieldsSet field. Required access: write_customers access scope.");
  });

  test("a save that never reaches Shopify shows the banner with the connection reason", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=ready`);
    const preview = previewOf(page);
    await expect(preview.locator("s-choice-list")).toBeVisible();
    const frame = page.frames().find((candidate) => candidate.url().includes("/preview"));
    await frame?.evaluate(() => {
      window.fetch = () => Promise.reject(new TypeError("Failed to fetch"));
    });

    await saveNewTier(preview);

    await expect(preview.locator("s-banner")).toContainText("Details: The connection dropped");
  });

  test("Try again asks Shopify for the customer a second time", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=load-failed`);
    const preview = previewOf(page);
    await expect(preview.locator("s-empty-state")).toHaveJSProperty("heading", "Loyalty tier didn’t load");
    const readBodies = await recordRequests(page);

    await preview.locator("s-empty-state s-button", { hasText: "Try again" }).click();

    await expect.poll(async () => (await readBodies()).length).toBe(1);
    await expect(preview.locator("s-empty-state")).toHaveJSProperty("heading", "Loyalty tier didn’t load");
  });

  test("copy buttons put the agent prompt with surface pos, and the file shown, on the clipboard", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `Build this extension from Polish's pos-action-menu-item template: call get_template with name "pos-action-menu-item" on the Polish MCP, then call start_here with surface "pos" and follow it.`,
    );

    await page.getByRole("tab", { name: "ActionModal.tsx" }).click();
    await page.getByRole("button", { name: "Copy code" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("shopify:admin/api/graphql.json");
  });

  test("the code panel labels each file with its extension target, and the config as not installed", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByRole("tab", { name: "MenuItem.tsx" })).toBeVisible();
    await expect(page.getByText("pos.customer-details.action.menu-item.render", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "ActionModal.tsx" }).click();
    await expect(page.getByText("pos.customer-details.action.render", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "shopify.extension.toml" }).click();
    await expect(page.getByText("Not installed: the CLI writes this file")).toBeVisible();
  });

  test("lists its notes, with a line for every screen that takes an action menu item, and its rules", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    const notes = page.getByRole("region", { name: "Notes" });
    await expect(notes).toContainText("Register details: menu item pos.register-details.action.menu-item.render, modal pos.register-details.action.render.");
    await expect(notes).toContainText("Cart line item: menu item pos.cart.line-item-details.action.menu-item.render");
    await expect(page.getByRole("region", { name: "Rules it follows" })).toContainText("POS-ACT-09");
  });
});

for (const [device, mode] of [["ipad", "dark"], ["ipad", "light"], ["iphone", "dark"], ["iphone", "light"]] as const) {
  test.describe(`every state on ${device} in ${mode} mode`, () => {
    for (const key of STATES) {
      test(`${key} renders without a console error and shows its marker`, async ({ page }) => {
        const errors = watchConsoleErrors(page);
        await page.goto(`${TEMPLATE_PAGE}?state=${key}&device=${device}&mode=${mode}`);
        const preview = previewOf(page);

        await expectMarkerOf(key, preview);

        expect(errors).toEqual([]);
      });
    }
  });
}

async function expectMarkerOf(key: StateKey, preview: FrameLocator): Promise<void> {
  const page = preview.locator("s-page");
  const emptyState = preview.locator("s-empty-state");
  if (key === "menu-item") {
    await expect(menuItemOf(preview)).toHaveText(MENU_ITEM_LABEL);
    await expect(preview.locator("s-page")).toHaveCount(0);
  }
  if (key === "loading") {
    await expect(preview.locator("s-spinner")).toHaveJSProperty("accessibilityLabel", "Loading loyalty tier");
    await expect(saveButtonOf(preview)).toHaveJSProperty("disabled", true);
  }
  if (key === "ready") {
    await expect(page.locator("s-text")).toHaveText("Jordan Rivera is on the Silver tier");
    await expect(preview.locator("s-choice-list")).toHaveJSProperty("values", ["silver"]);
  }
  if (key === "saving") {
    await saveNewTier(preview);
    await expect(saveButtonOf(preview)).toHaveJSProperty("loading", true);
  }
  if (key === "done") {
    await saveNewTier(preview);
    await expect(preview.getByRole("status")).toHaveText("Loyalty tier updated to Gold for Jordan Rivera");
    await expect(preview.getByTestId("pos-modal-sheet")).toHaveCount(0);
  }
  if (key === "failed") {
    await saveNewTier(preview);
    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "Loyalty tier update didn’t finish");
  }
  if (key === "denied") {
    await saveNewTier(preview);
    await expect(preview.locator("s-banner")).toContainText("Access denied for metafieldsSet field");
  }
  if (key === "changed") {
    await saveNewTier(preview);
    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "The tier changed after you opened this screen");
  }
  if (key === "load-failed") {
    await expect(emptyState).toHaveJSProperty("heading", "Loyalty tier didn’t load");
    await expect(emptyState).toHaveJSProperty("subheading", "Check the connection and try again. Details: The customer service is down");
  }
  if (key === "offline") {
    await expect(emptyState).toHaveJSProperty("heading", "You’re offline");
    await expect(saveButtonOf(preview)).toHaveJSProperty("disabled", true);
  }
  if (key === "worst-case") {
    await expect(page.locator("s-text")).toHaveText("Alexandria Montgomery-Featherstonehaugh Vandenberghe-Okonkwo the Third is on the founding-member-lifetime-legacy-tier tier");
    await expect(page).toHaveJSProperty("heading", "Update the loyalty tier of this customer");
    await expect(saveButtonOf(preview)).toHaveJSProperty("disabled", true);
  }
  if (key === "worst-case-menu-item") {
    await expect(menuItemOf(preview)).toHaveText("Update the loyalty tier of this customer after their membership review");
  }
}

test("a long action label leaves the title half of the header on an iPhone", async ({ page }) => {
  await page.goto(`${TEMPLATE_PAGE}/preview?state=worst-case&device=iphone&mode=light`);
  await page.locator("s-page s-button[slot=secondary-actions]").evaluate((button) => {
    button.textContent = "Save the new loyalty tier for this customer and close this screen";
  });

  const widths = await page.locator("s-page").evaluate((element) => {
    const widthOf = (selector: string): number => element.shadowRoot?.querySelector(selector)?.getBoundingClientRect().width ?? 0;
    return { header: widthOf(".header"), titles: widthOf(".titles"), actions: widthOf(".actions") };
  });

  expect(widths.actions).toBeLessThanOrEqual(widths.header / 2);
  expect(widths.titles).toBeGreaterThan(widths.header / 4);
});
