import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const STATES = ["nothing-yet", "setup-needed", "no-matches", "search-no-matches", "worst-case"] as const;

function previewFrame(page: Page): FrameLocator {
  return page.frameLocator('iframe[title="Empty state preview"]');
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

test.describe("the gallery index", () => {
  test("lists the empty state template and opens it", async ({ page }) => {
    await page.goto("/gallery");

    await page.getByRole("link", { name: /Empty state/ }).click();

    await expect(page).toHaveURL(/\/gallery\/empty-state/);
    await expect(page.getByRole("heading", { name: "Empty state", level: 1 })).toBeVisible();
  });
});

test.describe("nothing created yet", () => {
  test("names the first step in the heading, with a graphic, a subheading, Learn more and the create action", async ({ page }) => {
    await page.goto("/gallery/empty-state");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { name: "Price lists", level: 1 })).toBeVisible();
    await expect(frame.getByText("Create your first price list", { exact: true })).toBeVisible();
    await expect(frame.getByText("Price lists you create show up here")).toBeVisible();
    await expect(frame.getByRole("button", { name: "Create price list" })).toBeVisible();
    await expect(frame.getByRole("link", { name: "Learn more about price lists" }).or(frame.getByRole("button", { name: "Learn more about price lists" }))).toBeVisible();
  });

  test("the create action does the app's task, which the preview announces", async ({ page }) => {
    await page.goto("/gallery/empty-state");
    const frame = previewFrame(page);

    await frame.getByRole("button", { name: "Create price list" }).click();

    await expect(frame.getByRole("status").filter({ hasText: "your app opens its create flow here" })).toBeVisible();
  });
});

test.describe("a feature that needs setup", () => {
  test("names the cause in the heading and the next step in the one primary action", async ({ page }) => {
    await page.goto("/gallery/empty-state?state=setup-needed");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { name: "Ledger sync", level: 1 })).toBeVisible();
    await expect(frame.getByText("Ledger sync isn’t set up yet")).toBeVisible();
    await expect(frame.getByText("Connect your ledger and invoices show up here")).toBeVisible();

    await frame.getByRole("button", { name: "Set up ledger sync" }).click();

    await expect(frame.getByRole("status").filter({ hasText: "your app starts setup here" })).toBeVisible();
  });
});

test.describe("a table that a filter or search emptied", () => {
  test("keeps the filters that emptied the table above it and offers a way to change them, without a create button", async ({ page }) => {
    await page.goto("/gallery/empty-state?state=no-matches");
    const frame = previewFrame(page);

    await expect(frame.getByText("No price lists match those filters")).toBeVisible();
    await expect(frame.getByText("Try changing the filters or the search term")).toBeVisible();
    await expect(frame.getByText("Status: scheduled")).toBeVisible();
    await expect(frame.getByText("Currency: AUD")).toBeVisible();
    await expect(frame.getByRole("searchbox", { name: "Search price lists" })).toBeVisible();
    await expect(frame.getByRole("button", { name: "Clear all filters" })).toBeVisible();
    await expect(frame.getByRole("button", { name: /Create price list/ })).toHaveCount(0);
    await expect(page.getByText("It has no create action")).toBeVisible();
  });

  test("words a search that matched nothing differently from a filter", async ({ page }) => {
    await page.goto("/gallery/empty-state?state=search-no-matches");
    const frame = previewFrame(page);

    await expect(frame.getByText("No price lists match that search")).toBeVisible();
    await expect(frame.getByRole("searchbox", { name: "Search price lists" })).toHaveValue("cotton");
    await expect(frame.getByText("Try a different search term")).toBeVisible();
    await expect(frame.getByRole("button", { name: "Clear search" })).toBeVisible();
  });

  test("the clear action does the app's task, which the preview announces", async ({ page }) => {
    await page.goto("/gallery/empty-state?state=no-matches");
    const frame = previewFrame(page);

    await frame.getByRole("button", { name: "Clear all filters" }).click();

    await expect(frame.getByRole("status").filter({ hasText: "your app clears the filters here" })).toBeVisible();
  });
});

test.describe("the states", () => {
  for (const state of STATES) {
    test(`shows the page title on a full page load in the ${state} state`, async ({ page }) => {
      await page.goto(`/gallery/empty-state/preview?state=${state}`);

      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });
  }

  test("worst case keeps a very long name inside the preview", async ({ page }) => {
    await page.goto("/gallery/empty-state?state=worst-case");
    const frame = previewFrame(page);

    await expect(frame.getByText(/Create your first wholesale price list for distributors/)).toBeVisible();
    const frameBox = await page.locator('iframe[title="Empty state preview"]').boundingBox();
    const button = await frame.getByRole("button", { name: /Create wholesale price list/ }).boundingBox();
    expect((button?.x ?? 0) + (button?.width ?? 0)).toBeLessThanOrEqual((frameBox?.x ?? 0) + (frameBox?.width ?? 0));
  });

  test("writes the state into the page address and opens on the state in it", async ({ page }) => {
    await page.goto("/gallery/empty-state");

    await page.getByRole("button", { name: "Setup needed", exact: true }).click();
    await expect(page).toHaveURL(/state=setup-needed/);

    await page.goto("/gallery/empty-state?state=no-matches");
    await expect(page.getByRole("button", { name: "No matches", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("the width switch", () => {
  for (const state of ["nothing-yet", "no-matches"] as const) {
    test(`keeps the ${state} state inside the preview on mobile`, async ({ page }) => {
      await page.goto(`/gallery/empty-state?state=${state}&width=mobile`);
      const frame = previewFrame(page);

      const action = frame.getByRole("button", { name: state === "nothing-yet" ? "Create price list" : "Clear all filters" });
      await expect(action).toBeVisible();
      const frameBox = await page.locator('iframe[title="Empty state preview"]').boundingBox();
      const actionBox = await action.boundingBox();
      expect((actionBox?.x ?? 0) + (actionBox?.width ?? 0)).toBeLessThanOrEqual((frameBox?.x ?? 0) + (frameBox?.width ?? 0));
    });
  }
});

test.describe("the notes and the copy buttons", () => {
  test("tell the engineer when to use this template and when the list page's own is enough", async ({ page }) => {
    await page.goto("/gallery/empty-state");

    await expect(page.getByText("The list page already has the nothing yet and no matches states built in")).toBeVisible();
    await expect(page.getByText("Use the list page's built-in empty state when the page is a list page")).toBeVisible();
  });

  test("Copy code puts the template's code on the clipboard", async ({ page }) => {
    await page.goto("/gallery/empty-state");

    await page.getByRole("button", { name: "Copy code" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("export function NothingYetPage(");
  });

  test("Copy prompt for your agent copies one line that names the template and get_template", async ({ page }) => {
    await page.goto("/gallery/empty-state");

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).not.toContain("\n");
    expect(copied).toContain("empty-state");
    expect(copied).toContain("get_template");
  });
});
