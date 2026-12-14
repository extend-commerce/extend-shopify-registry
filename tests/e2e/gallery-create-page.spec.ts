import { expect, test, type FrameLocator, type Page } from "@playwright/test";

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

  test("shows the save bar when the name changes, and Discard puts it back", async ({ page }) => {
    await page.goto("/gallery/create-page?state=dirty");
    const frame = previewFrame(page);

    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
    await frame.getByRole("textbox", { name: "Name" }).fill("Spring wholesale revised");
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();

    await discardChanges(page);

    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
    await expect(frame.getByRole("textbox", { name: "Name" })).toHaveValue("Spring wholesale");
  });
});

test.describe("validation", () => {
  test("focuses the name when it is the first invalid field", async ({ page }) => {
    await page.goto("/gallery/create-page?state=invalid");
    const frame = previewFrame(page);
    const name = frame.getByRole("textbox", { name: "Name" });

    await name.fill("");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription("Enter a price list name");
    await expect(frame.getByRole("status").filter({ hasText: "Price list created" })).toHaveCount(0);
  });

  test("focuses the catalog page when the name is valid and the URL is not", async ({ page }) => {
    await page.goto("/gallery/create-page?state=invalid");
    const frame = previewFrame(page);
    const catalogPage = frame.getByRole("textbox", { name: "Catalog page" });

    await catalogPage.fill("example.com");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(catalogPage).toBeFocused();
    await expect(catalogPage).toHaveAccessibleDescription("Enter a full URL, like https://example.com/prices");
    await expect(frame.getByRole("textbox", { name: "Name" })).toHaveValue("Spring wholesale");
  });

  test("focuses the percent field when it is the first invalid field", async ({ page }) => {
    await page.goto("/gallery/create-page?state=invalid");
    const frame = previewFrame(page);

    await frame.getByRole("combobox", { name: "Adjustment" }).selectOption({ label: "Percent off" });
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(frame.getByLabel("Percent off standard prices")).toBeFocused();
    await expect(frame.getByText("Enter a percent from 0 to 100")).toBeVisible();
  });
});

test.describe("the resource picker", () => {
  test("merges a pick, treats cancel as no change, and counts products already on the list", async ({ page }) => {
    await page.goto("/gallery/create-page?state=nothing-picked");
    const frame = previewFrame(page);

    await frame.getByRole("button", { name: "Add products" }).click();
    await bringPreviewToTop(page);
    const dialog = frame.getByRole("dialog", { name: "Resource picker" });
    await expect(dialog.getByText("Preview stand-in")).toBeVisible();
    await dialog.getByRole("checkbox", { name: "Blue sweater" }).check();
    await dialog.getByRole("button", { name: "Add selected products" }).click();

    await expect(frame.getByText("Blue sweater")).toBeVisible();
    await expect(frame.getByText("Small, Large")).toBeVisible();
    await expect(frame.getByText("1 product added")).toBeVisible();
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();

    await frame.getByRole("button", { name: "Add products" }).click();
    await bringPreviewToTop(page);
    await frame.getByRole("dialog", { name: "Resource picker" }).getByRole("button", { name: "Cancel" }).click();
    await expect(frame.getByText("Wool scarf")).toHaveCount(0);

    await frame.getByRole("button", { name: "Add products" }).click();
    await bringPreviewToTop(page);
    const again = frame.getByRole("dialog", { name: "Resource picker" });
    await expect(again.getByRole("checkbox", { name: "Blue sweater" })).toBeChecked();
    await again.getByRole("checkbox", { name: "Wool scarf" }).check();
    await again.getByRole("button", { name: "Add selected products" }).click();

    await expect(frame.getByText("1 product added. 1 was already on the list.")).toBeVisible();
    await expect(frame.getByText("Wool scarf")).toBeVisible();
  });

  test("removes a row and marks the form dirty", async ({ page }) => {
    await page.goto("/gallery/create-page?state=many-products");
    const frame = previewFrame(page);

    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
    await frame.getByRole("button", { name: "Remove Blue sweater from this price list" }).click();

    await expect(frame.getByText("Blue sweater", { exact: true })).toHaveCount(0);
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
    await expect(frame.getByText("Check your connection and try again")).toBeVisible();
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

test.describe("many products", () => {
  test("pages through hundreds of products and searches them", async ({ page }) => {
    await page.goto("/gallery/create-page?state=many-products");
    const frame = previewFrame(page);

    await expect(frame.getByText("240", { exact: true })).toBeVisible();
    await expect(frame.getByText("Blue sweater", { exact: true })).toBeVisible();
    await expect(frame.getByText("Product 11", { exact: true })).toHaveCount(0);

    await frame.getByRole("button", { name: "Show next" }).click();
    await expect(frame.getByText("Product 11", { exact: true })).toBeVisible();

    await frame.getByRole("searchbox", { name: "Search products" }).fill("Product 240");
    await expect(frame.getByText("Product 240", { exact: true })).toBeVisible();
    await expect(frame.getByText("Product 11", { exact: true })).toHaveCount(0);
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
