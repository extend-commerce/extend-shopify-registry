import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const STATES = ["data", "loading", "empty", "no-matches", "worst-case"] as const;

function previewFrame(page: Page): FrameLocator {
  return page.frameLocator('iframe[title="List page preview"]');
}

function pageAction(frame: FrameLocator) {
  return frame.locator('s-button[slot="primary-action"]').first();
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

test.describe("the gallery index", () => {
  test("lists the list page template and opens it", async ({ page }) => {
    await page.goto("/gallery");

    await page.getByRole("link", { name: /List page/ }).click();

    await expect(page).toHaveURL(/\/gallery\/list-page/);
    await expect(page.getByRole("heading", { name: "List page", level: 1 })).toBeVisible();
  });
});

test.describe("the list page preview", () => {
  test("renders the page, its primary action and rows inside the frame", async ({ page }) => {
    await page.goto("/gallery/list-page");
    const frame = previewFrame(page);

    await expect(frame.getByText("Price lists", { exact: true }).first()).toBeVisible();
    await expect(pageAction(frame)).toBeVisible();
    await expect(frame.getByRole("link", { name: "Standard wholesale" })).toBeVisible();
    await expect(page.getByTestId("preview-frame").getByText("Example app")).toBeVisible();
  });

  for (const state of STATES) {
    test(`shows the primary page action on a full page load in the ${state} state`, async ({ page }) => {
      await page.goto(`/gallery/list-page/preview?state=${state}`);

      await expect(page.locator('s-button[slot="primary-action"]').first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Create price list" }).first()).toBeVisible();
    });
  }

  test("keeps the primary page action when the state switch reloads the preview", async ({ page }) => {
    await page.goto("/gallery/list-page");
    const frame = previewFrame(page);

    for (const label of ["Loading", "Empty", "No matches", "Worst case", "Data"]) {
      await page.getByRole("button", { name: label, exact: true }).click();
      await expect(pageAction(frame)).toBeVisible();
    }
  });
});

test.describe("the state switch", () => {
  test("shows the loading state with a named spinner", async ({ page }) => {
    await page.goto("/gallery/list-page");

    await page.getByRole("button", { name: "Loading", exact: true }).click();

    await expect(previewFrame(page).locator('[role="status"] s-text', { hasText: "Loading price lists" })).toBeVisible();
  });

  test("shows Shopify-style empty state with a graphic, a Learn more action and a create action", async ({ page }) => {
    await page.goto("/gallery/list-page");

    await page.getByRole("button", { name: "Empty", exact: true }).click();

    const frame = previewFrame(page);
    await expect(frame.getByText("Create your first price list")).toBeVisible();
    await expect(frame.getByRole("link", { name: /Learn more/ })).toBeVisible();
    await expect(frame.getByRole("button", { name: "Export price lists" })).toHaveCount(0);
  });

  test("shows no matches with a secondary Clear all filters action and one primary action", async ({ page }) => {
    await page.goto("/gallery/list-page");

    await page.getByRole("button", { name: "No matches", exact: true }).click();

    const frame = previewFrame(page);
    await expect(frame.getByText("No price lists match those filters")).toBeVisible();
    await expect(frame.getByRole("button", { name: "Clear all filters" })).toBeVisible();
    await expect(frame.locator('s-button[variant="primary"]')).toHaveCount(1);
  });

  test("shows long names, empty values and the Not set label in the worst case", async ({ page }) => {
    await page.goto("/gallery/list-page");

    await page.getByRole("button", { name: "Worst case", exact: true }).click();

    const frame = previewFrame(page);
    await expect(frame.getByRole("link", { name: /International distributor contract pricing/ }).first()).toBeVisible();
    await expect(frame.getByText("Not set").first()).toBeVisible();
  });

  test("writes the state into the page address", async ({ page }) => {
    await page.goto("/gallery/list-page");

    await page.getByRole("button", { name: "Empty", exact: true }).click();

    await expect(page).toHaveURL(/state=empty/);
  });

  test("opens on the state named in the address", async ({ page }) => {
    await page.goto("/gallery/list-page?state=empty&width=mobile");

    await expect(page.getByRole("button", { name: "Empty", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(previewFrame(page).getByText("Create your first price list")).toBeVisible();
  });
});

test.describe("the width switch", () => {
  test("narrows the preview to a 375 px viewport and hides the frame nav on mobile, then restores desktop", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto("/gallery/list-page");
    const iframe = page.getByTestId("preview-iframe");
    const desktopWidth = (await iframe.boundingBox())?.width ?? 0;
    expect(desktopWidth).toBeGreaterThan(700);

    await page.getByRole("button", { name: "Mobile", exact: true }).click();

    await expect.poll(async () => (await iframe.boundingBox())?.width).toBe(375);
    await expect(page.getByTestId("preview-frame").getByText("Settings")).toHaveCount(0);
    await expect(pageAction(previewFrame(page))).toBeVisible();

    await page.getByRole("button", { name: "Desktop", exact: true }).click();

    await expect.poll(async () => (await iframe.boundingBox())?.width ?? 0).toBeGreaterThan(700);
  });

  test("shows the table as stacked rows at mobile width", async ({ page }) => {
    await page.goto("/gallery/list-page?width=mobile");

    await expect(previewFrame(page).getByRole("link", { name: "Standard wholesale" })).toBeVisible();
    await expect(previewFrame(page).getByRole("columnheader", { name: "Currency" })).toHaveCount(0);
  });
});

test.describe("the copy buttons", () => {
  test("Copy code puts the template's code on the clipboard", async ({ page }) => {
    await page.goto("/gallery/list-page");

    await page.getByRole("button", { name: "Copy code" }).click();

    await expect(page.getByRole("status").filter({ hasText: "Copied" })).toBeAttached();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("export function ListPage<Row extends TableRow>(");
    expect(copied).toContain('from "@/hooks/use-wc"');
  });

  test("Copy code copies the file that is shown", async ({ page }) => {
    await page.goto("/gallery/list-page");

    await page.getByRole("tab", { name: "list-page-query.ts", exact: true }).click();
    await page.getByRole("button", { name: "Copy code" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("export function applyQuery<Row extends TableRow>(");
    expect(copied).not.toContain("export function ListPage<");
  });

  test("Copy prompt for your agent copies one line that names the template and get_template", async ({ page }) => {
    await page.goto("/gallery/list-page");

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).not.toContain("\n");
    expect(copied).toContain("list-page");
    expect(copied).toContain("get_template");
  });
});

test.describe("using the preview", () => {
  test("search narrows the rows, and a search with no result offers Clear search", async ({ page }) => {
    await page.goto("/gallery/list-page");
    const frame = previewFrame(page);

    await frame.getByRole("searchbox", { name: "Search price lists" }).fill("europe");
    await expect(frame.getByRole("link", { name: "Europe wholesale" })).toBeVisible();
    await expect(frame.getByRole("link", { name: "Standard wholesale" })).toHaveCount(0);

    await frame.getByRole("searchbox", { name: "Search price lists" }).fill("zzz");
    await expect(frame.getByText("No price lists match that search")).toBeVisible();

    await frame.getByRole("button", { name: "Clear search" }).click();
    await expect(frame.getByRole("link", { name: "Standard wholesale" })).toBeVisible();
  });

  test("selecting a row swaps the filters for the count and bulk actions", async ({ page }) => {
    await page.goto("/gallery/list-page");
    const frame = previewFrame(page);

    await frame.getByRole("checkbox", { name: "Select Standard wholesale" }).check();

    await expect(frame.getByText("1 of 10 selected")).toBeVisible();
    await expect(frame.getByRole("button", { name: "Activate" })).toBeVisible();
  });

  test("saved views leave a view as Custom when a filter changes, and save it as a new view", async ({ page }) => {
    await page.goto("/gallery/list-page?views=on");
    const frame = previewFrame(page);
    const viewPicker = frame.getByRole("combobox", { name: "Saved view" });
    await expect(viewPicker).toBeVisible();
    await expect(frame.getByRole("button", { name: "Save as view" })).toHaveCount(0);

    await frame.getByRole("button", { name: "Status", exact: true }).click();
    await frame.getByRole("checkbox", { name: "Active" }).check();

    await expect(frame.getByRole("button", { name: "Save as view" })).toBeVisible();
    await frame.getByRole("button", { name: "Save as view" }).click();
    await frame.getByRole("textbox", { name: "View name" }).fill("Active lists");
    await frame.getByRole("button", { name: "Save view" }).click();

    await expect(frame.getByRole("button", { name: "Save as view" })).toHaveCount(0);
    await expect(viewPicker).toContainText("Active lists");
  });

  test("saved views are off until switched on", async ({ page }) => {
    await page.goto("/gallery/list-page");
    const frame = previewFrame(page);
    await expect(frame.getByRole("combobox", { name: "Saved view" })).toHaveCount(0);

    await page.getByRole("button", { name: "On", exact: true }).click();

    await expect(frame.getByRole("combobox", { name: "Saved view" })).toBeVisible();
  });
});
