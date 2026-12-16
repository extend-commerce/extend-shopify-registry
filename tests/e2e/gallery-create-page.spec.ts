import { expect, test, type FrameLocator, type Locator, type Page } from "@playwright/test";

const LEARNED_STATES = [
  "untouched",
  "dirty",
  "invalid",
  "saving",
  "save-failed",
  "unfinished",
  "created",
  "nothing-picked",
  "many-products",
  "worst-case",
] as const;

function previewFrame(page: Page): FrameLocator {
  return page.frameLocator('iframe[title="Create page preview"]');
}

async function discardChanges(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await previewFrame(page).getByRole("button", { name: "Discard" }).click();
}

async function bringPreviewToTop(page: Page): Promise<void> {
  await page.locator('iframe[title="Create page preview"]').evaluate((iframe) => {
    iframe.scrollIntoView({ block: "start" });
  });
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

test.describe("the gallery index", () => {
  test("lists the create page template and opens it", async ({ page }) => {
    await page.goto("/gallery");

    await page.getByRole("link", { name: /Create page/ }).click();

    await expect(page).toHaveURL(/\/gallery\/create-page/);
    await expect(page.getByRole("heading", { name: "Create page", level: 1 })).toBeVisible();
  });
});

test.describe("the create page preview", () => {
  test("shows the title, the breadcrumb and no Delete or Duplicate", async ({ page }) => {
    await page.goto("/gallery/create-page");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { name: "Create price list", level: 1 })).toBeVisible();
    await expect(frame.getByRole("link", { name: "Price lists", exact: true })).toBeVisible();
    await expect(frame.getByRole("button", { name: "Delete" })).toHaveCount(0);
    await expect(frame.getByRole("button", { name: "Duplicate" })).toHaveCount(0);
    await expect(frame.getByRole("button", { name: "Save", exact: true })).toHaveCount(0);
    await expect(frame.getByText("Add the products this price list applies to")).toBeVisible();
  });

  for (const state of LEARNED_STATES) {
    test(`shows the page title on a full page load in the ${state} state`, async ({ page }) => {
      await page.goto(`/gallery/create-page/preview?state=${state}`);

      await expect(page.getByRole("heading", { name: "Create price list", level: 1 })).toBeVisible();
    });
  }
});

test.describe("the fields", () => {
  test("hides the percent field until the merchant chooses percent off", async ({ page }) => {
    await page.goto("/gallery/create-page?state=nothing-picked");
    const frame = previewFrame(page);

    await expect(frame.getByRole("textbox", { name: "Description" })).toBeVisible();
    await expect(frame.getByRole("textbox", { name: "Catalog page" })).toHaveValue("https://example.com/prices");
    await expect(frame.getByLabel("Percent off standard prices")).toHaveCount(0);

    await frame.getByRole("combobox", { name: "Adjustment" }).selectOption({ label: "Percent off" });

    await expect(frame.getByLabel("Percent off standard prices")).toBeVisible();
  });

  test("opens the dirty state with the save bar showing, and Discard clears the typed values", async ({ page }) => {
    await page.goto("/gallery/create-page?state=dirty");
    const frame = previewFrame(page);

    await expect(frame.getByRole("textbox", { name: "Name" })).toHaveValue("Spring wholesale");
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();

    await discardChanges(page);

    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
    await expect(frame.getByRole("textbox", { name: "Name" })).toHaveValue("");
  });

  test("shows the save bar when the first value is typed into the untouched form", async ({ page }) => {
    await page.goto("/gallery/create-page?state=untouched");
    const frame = previewFrame(page);

    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
    await frame.getByRole("textbox", { name: "Name" }).fill("Spring wholesale");

    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();
  });

  test("marks the percent field as required", async ({ page }) => {
    await page.goto("/gallery/create-page?state=untouched");
    const frame = previewFrame(page);

    await frame.getByRole("combobox", { name: "Adjustment" }).selectOption({ label: "Percent off" });

    await expect(frame.locator("s-number-field[name='percent-off']")).toHaveAttribute("required", /.*/);
  });
});

test.describe("validation", () => {
  test("opens the invalid state with an empty name and a bad URL, and Save shows both errors and focuses the name", async ({ page }) => {
    await page.goto("/gallery/create-page?state=invalid");
    const frame = previewFrame(page);
    const name = frame.getByRole("textbox", { name: "Name" });

    await expect(name).toHaveValue("");
    await expect(frame.getByRole("textbox", { name: "Catalog page" })).toHaveValue("example.com");
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription("Enter a price list name");
    await expect(frame.getByRole("textbox", { name: "Catalog page" })).toHaveAccessibleDescription(
      "Enter a full URL, like https://example.com/prices",
    );
    await expect(frame.getByRole("status").filter({ hasText: "Price list created" })).toHaveCount(0);
  });

  test("focuses the catalog page when the name is valid and the URL is not", async ({ page }) => {
    await page.goto("/gallery/create-page?state=invalid");
    const frame = previewFrame(page);
    const catalogPage = frame.getByRole("textbox", { name: "Catalog page" });

    await frame.getByRole("textbox", { name: "Name" }).fill("Spring wholesale");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(catalogPage).toBeFocused();
    await expect(catalogPage).toHaveAccessibleDescription("Enter a full URL, like https://example.com/prices");
  });

  test("focuses the percent field when it is the first invalid field", async ({ page }) => {
    await page.goto("/gallery/create-page?state=dirty");
    const frame = previewFrame(page);

    await frame.getByRole("combobox", { name: "Adjustment" }).selectOption({ label: "Percent off" });
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(frame.getByLabel("Percent off standard prices")).toBeFocused();
    await expect(frame.getByText("Enter a percent from 0 to 100")).toBeVisible();
  });
});

async function openPicker(page: Page): Promise<Locator> {
  const frame = previewFrame(page);
  await frame.getByRole("button", { name: "Add products" }).click();
  await bringPreviewToTop(page);
  return frame.getByRole("dialog", { name: "Resource picker" });
}

async function confirmPicker(dialog: Locator): Promise<void> {
  await dialog.getByRole("button", { name: "Add selected products" }).click();
}

test.describe("the resource picker", () => {
  test("adds a pick, shows its variants, and marks the form dirty", async ({ page }) => {
    await page.goto("/gallery/create-page?state=nothing-picked");
    const frame = previewFrame(page);

    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
    const dialog = await openPicker(page);
    await expect(dialog.getByText("Preview stand-in")).toBeVisible();
    await dialog.getByRole("checkbox", { name: "Blue sweater", exact: true }).check();
    await confirmPicker(dialog);

    await expect(frame.getByText("Blue sweater", { exact: true })).toBeVisible();
    await expect(frame.getByText("Small, Large")).toBeVisible();
    await expect(frame.getByText("1 product added")).toBeVisible();
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();
  });

  test("treats cancel as no change", async ({ page }) => {
    await page.goto("/gallery/create-page?state=nothing-picked");
    const frame = previewFrame(page);
    const first = await openPicker(page);
    await first.getByRole("checkbox", { name: "Blue sweater", exact: true }).check();
    await confirmPicker(first);

    const second = await openPicker(page);
    await second.getByRole("checkbox", { name: "Wool scarf", exact: true }).check();
    await second.getByRole("checkbox", { name: "Blue sweater", exact: true }).uncheck();
    await second.getByRole("button", { name: "Cancel" }).click();

    await expect(frame.getByText("Blue sweater", { exact: true })).toBeVisible();
    await expect(frame.getByText("Wool scarf")).toHaveCount(0);
  });

  test("opens with the current products ticked and adds a new one after them", async ({ page }) => {
    await page.goto("/gallery/create-page?state=nothing-picked");
    const frame = previewFrame(page);
    const first = await openPicker(page);
    await first.getByRole("checkbox", { name: "Wool scarf", exact: true }).check();
    await confirmPicker(first);

    const second = await openPicker(page);
    await expect(second.getByRole("checkbox", { name: "Wool scarf", exact: true })).toBeChecked();
    await second.getByRole("checkbox", { name: "Blue sweater", exact: true }).check();
    await confirmPicker(second);

    await expect(frame.getByText("1 product added", { exact: true })).toBeVisible();
    const titles = await frame.getByText(/^(Wool scarf|Blue sweater)$/).allTextContents();
    expect(titles).toEqual(["Wool scarf", "Blue sweater"]);
  });

  test("removes a product the merchant unticks in the picker", async ({ page }) => {
    await page.goto("/gallery/create-page?state=nothing-picked");
    const frame = previewFrame(page);
    const first = await openPicker(page);
    await first.getByRole("checkbox", { name: "Blue sweater", exact: true }).check();
    await first.getByRole("checkbox", { name: "Wool scarf", exact: true }).check();
    await confirmPicker(first);

    const second = await openPicker(page);
    await second.getByRole("checkbox", { name: "Blue sweater", exact: true }).uncheck();
    await confirmPicker(second);

    await expect(frame.getByText("1 product removed", { exact: true })).toBeVisible();
    await expect(frame.getByText("Blue sweater", { exact: true })).toHaveCount(0);
    await expect(frame.getByText("Wool scarf", { exact: true })).toBeVisible();
  });

  test("takes the variants the merchant changes for a product that stays", async ({ page }) => {
    await page.goto("/gallery/create-page?state=nothing-picked");
    const frame = previewFrame(page);
    const first = await openPicker(page);
    await first.getByRole("checkbox", { name: "Blue sweater", exact: true }).check();
    await confirmPicker(first);
    await expect(frame.getByText("Small, Large")).toBeVisible();

    const second = await openPicker(page);
    await second.getByRole("checkbox", { name: "Large", exact: true }).uncheck();
    await confirmPicker(second);

    await expect(frame.getByText("Variants changed on 1 product")).toBeVisible();
    await expect(frame.getByText("Small", { exact: true })).toBeVisible();
    await expect(frame.getByText("Small, Large")).toHaveCount(0);
    await expect(frame.getByText("Blue sweater", { exact: true })).toBeVisible();
  });

  test("a variant-only change shows the save bar, and Discard puts the variants back", async ({ page }) => {
    await page.goto("/gallery/create-page?state=nothing-picked");
    const frame = previewFrame(page);
    const saveBar = frame.getByRole("region", { name: "Save bar" });
    const first = await openPicker(page);
    await first.getByRole("checkbox", { name: "Blue sweater", exact: true }).check();
    await confirmPicker(first);
    await frame.getByRole("button", { name: "Save", exact: true }).click();
    await expect(frame.getByRole("status").filter({ hasText: "Price list created" })).toBeVisible();
    await expect(saveBar).toBeHidden();
    await expect(frame.getByText("Small, Large")).toBeVisible();

    const second = await openPicker(page);
    await second.getByRole("checkbox", { name: "Large", exact: true }).uncheck();
    await confirmPicker(second);

    await expect(frame.getByText("Variants changed on 1 product")).toBeVisible();
    await expect(saveBar).toBeVisible();

    await discardChanges(page);

    await expect(saveBar).toBeHidden();
    await expect(frame.getByText("Small, Large")).toBeVisible();
  });

  test("empties the list when every product is unticked", async ({ page }) => {
    await page.goto("/gallery/create-page?state=nothing-picked");
    const frame = previewFrame(page);
    const first = await openPicker(page);
    await first.getByRole("checkbox", { name: "Wool scarf", exact: true }).check();
    await confirmPicker(first);

    const second = await openPicker(page);
    await second.getByRole("checkbox", { name: "Wool scarf", exact: true }).uncheck();
    await confirmPicker(second);

    await expect(frame.getByText("1 product removed", { exact: true })).toBeVisible();
    await expect(frame.getByText("No products on this price list")).toBeVisible();
  });

  test("shows Add products as a secondary button in the empty section", async ({ page }) => {
    await page.goto("/gallery/create-page?state=nothing-picked");
    const frame = previewFrame(page);

    await expect(frame.getByRole("button", { name: "Add products" })).toBeVisible();
    await expect(frame.locator("s-empty-state s-button[slot='secondary-actions']")).toHaveAttribute("variant", "secondary");
    await expect(frame.locator("s-button[variant='primary'], s-button[slot='primary-action']")).toHaveCount(0);
  });

  test("removes a row and marks the form dirty", async ({ page }) => {
    await page.goto("/gallery/create-page?state=many-products");
    const frame = previewFrame(page);

    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
    await frame.getByRole("button", { name: "Remove Navy crew sweater from this price list" }).click();

    await expect(frame.getByText("Navy crew sweater", { exact: true })).toHaveCount(0);
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();
  });
});

test.describe("saving", () => {
  test("shows Saving, then a toast, and records the create", async ({ page }) => {
    await page.goto("/gallery/create-page?state=saving");
    const frame = previewFrame(page);

    await frame.getByRole("textbox", { name: "Description" }).fill("Prices for the spring catalog, revised");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(frame.getByRole("button", { name: "Saving" })).toBeVisible();
    await expect(frame.getByRole("status").filter({ hasText: "Price list created" })).toBeVisible();
    await expect(frame.locator("[data-created-name]")).toHaveAttribute("data-created-name", "Spring wholesale");
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
    await expect(frame.getByRole("textbox", { name: "Description" })).toHaveValue("Prices for the spring catalog, revised");
  });

  test("a failed save keeps every value and the save bar", async ({ page }) => {
    await page.goto("/gallery/create-page?state=save-failed");
    const frame = previewFrame(page);

    await frame.getByRole("textbox", { name: "Name" }).fill("Spring wholesale revised");
    await frame.getByRole("textbox", { name: "Catalog page" }).fill("https://example.com/wholesale");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(frame.getByText("Price list couldn’t be created")).toBeVisible();
    await expect(frame.getByText("Your values are still here. Try again")).toBeVisible();
    await expect(frame.getByRole("textbox", { name: "Name" })).toHaveValue("Spring wholesale revised");
    await expect(frame.getByRole("textbox", { name: "Catalog page" })).toHaveValue("https://example.com/wholesale");
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();
    await expect(frame.getByRole("status").filter({ hasText: "Price list created" })).toHaveCount(0);
  });

  test("a save that does not finish tells the merchant to check the list and keeps every value", async ({ page }) => {
    await page.clock.install();
    await page.goto("/gallery/create-page?state=unfinished");
    const frame = previewFrame(page);

    await frame.getByRole("textbox", { name: "Name" }).fill("Spring wholesale revised");
    await frame.getByRole("textbox", { name: "Description" }).fill("Do not lose this description");
    await frame.getByRole("button", { name: "Save", exact: true }).click();
    await page.clock.fastForward(10_000);

    await expect(frame.getByText("The save didn’t finish")).toBeVisible();
    await expect(frame.getByText("Check the price lists before you try again")).toBeVisible();
    await expect(frame.getByText(/nothing was created/i)).toHaveCount(0);
    await expect(frame.getByText("Price list couldn’t be created")).toHaveCount(0);
    await expect(frame.getByRole("textbox", { name: "Name" })).toHaveValue("Spring wholesale revised");
    await expect(frame.getByRole("textbox", { name: "Description" })).toHaveValue("Do not lose this description");
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();
    await expect(frame.getByRole("button", { name: "Retry" })).toBeVisible();
  });
});

test.describe("retrying a save", () => {
  test("sends the same idempotency key on every try until a create succeeds, then a new one", async ({ page }) => {
    await page.clock.install();
    await page.goto("/gallery/create-page?state=unfinished");
    const frame = previewFrame(page);
    const keys = async (): Promise<string[]> =>
      ((await frame.locator("[data-attempted-keys]").getAttribute("data-attempted-keys")) ?? "").split(" ").filter(Boolean);

    await frame.getByRole("button", { name: "Save", exact: true }).click();
    await page.clock.fastForward(10_000);
    await expect(frame.getByText("The save didn’t finish")).toBeVisible();
    await frame.getByRole("textbox", { name: "Name" }).fill("Spring wholesale, second try");
    await frame.getByRole("button", { name: "Retry" }).click();
    await page.clock.fastForward(10_000);
    await expect(frame.getByText("The save didn’t finish")).toBeVisible();

    const tried = await keys();
    expect(tried).toHaveLength(2);
    expect(tried[0]).toBe(tried[1]);
    expect(tried[0]).toMatch(/^[0-9a-f-]{36}$/);
  });

  test("makes a new key for the next price list after a create succeeded", async ({ page }) => {
    await page.goto("/gallery/create-page?state=created");
    const frame = previewFrame(page);
    const keys = async (): Promise<string[]> =>
      ((await frame.locator("[data-attempted-keys]").getAttribute("data-attempted-keys")) ?? "").split(" ").filter(Boolean);

    await frame.getByRole("button", { name: "Save", exact: true }).click();
    await expect(frame.getByRole("status").filter({ hasText: "Price list created" })).toBeVisible();
    await frame.getByRole("textbox", { name: "Name" }).fill("Autumn wholesale");
    await frame.getByRole("button", { name: "Save", exact: true }).click();
    await expect.poll(async () => (await keys()).length).toBe(2);

    const tried = await keys();
    expect(tried[0]).not.toBe(tried[1]);
  });
});

test.describe("many products", () => {
  test("pages through hundreds of products and searches them", async ({ page }) => {
    await page.goto("/gallery/create-page?state=many-products");
    const frame = previewFrame(page);

    await expect(frame.getByText("240", { exact: true })).toBeVisible();
    await expect(frame.getByText("Navy crew sweater", { exact: true })).toBeVisible();
    await expect(frame.getByText("Navy wool socks", { exact: true })).toHaveCount(0);
    await expect(frame.getByText(/^Product \d+$/)).toHaveCount(0);

    await frame.getByRole("button", { name: "Show next" }).click();
    await expect(frame.getByText("Navy wool socks", { exact: true })).toBeVisible();

    await frame.getByRole("searchbox", { name: "Search products" }).fill("Stone quilted jacket");
    await expect(frame.getByText("Stone quilted jacket", { exact: true })).toBeVisible();
    await expect(frame.getByText("Navy wool socks", { exact: true })).toHaveCount(0);
  });

  test("the worst case keeps a long name, the percent field and a long product title", async ({ page }) => {
    await page.goto("/gallery/create-page?state=worst-case");
    const frame = previewFrame(page);

    await expect(frame.getByRole("textbox", { name: "Name" })).toHaveValue(/International distributor contract pricing/);
    await expect(frame.getByLabel("Percent off standard prices")).toHaveValue("100");
    await expect(frame.getByText(/Alexandria Montgomery-Featherstonehaugh/)).toBeVisible();
  });
});

test.describe("the width switch", () => {
  test("keeps the name field inside the frame on mobile", async ({ page }) => {
    await page.goto("/gallery/create-page?state=worst-case&width=mobile");
    const frame = previewFrame(page);

    await expect(frame.getByRole("textbox", { name: "Name" })).toBeVisible();
    const frameBox = await page.locator('iframe[title="Create page preview"]').boundingBox();
    const field = await frame.getByRole("textbox", { name: "Name" }).boundingBox();
    expect((field?.x ?? 0) + (field?.width ?? 0)).toBeLessThanOrEqual((frameBox?.x ?? 0) + (frameBox?.width ?? 0) + 1);
  });
});

test.describe("the copy buttons", () => {
  test("Copy code puts the template's code on the clipboard", async ({ page }) => {
    await page.goto("/gallery/create-page");

    await page.getByRole("button", { name: "Copy code" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("export function CreatePage(");
    expect(copied).toContain('from "@/hooks/use-save-bar-form"');
  });
});
