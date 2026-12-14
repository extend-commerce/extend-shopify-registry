import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const STATES = ["data", "loading", "updating", "empty", "failed", "breakdown-failed", "worst-case"] as const;

function previewFrame(page: Page): FrameLocator {
  return page.frameLocator('iframe[title="Report page preview"]');
}

test.describe("the gallery index", () => {
  test("lists the report page and opens it", async ({ page }) => {
    await page.goto("/gallery");

    await page.getByRole("link", { name: /Report page/ }).click();

    await expect(page).toHaveURL(/\/gallery\/report-page/);
    await expect(page.getByRole("heading", { name: "Report page", level: 1 })).toBeVisible();
  });
});

test.describe("the report page preview", () => {
  test("shows the title, both metric cards and a total that matches the customers card", async ({ page }) => {
    await page.goto("/gallery/report-page");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { name: "Price list report", level: 1 })).toBeVisible();
    await expect(frame.getByRole("heading", { name: "Price lists", exact: true })).toBeVisible();
    await expect(frame.getByRole("heading", { name: "Customers on a list" })).toBeVisible();
    await expect(frame.getByText("Customers 48")).toBeVisible();
    await expect(frame.getByText("4%", { exact: true }).first()).toBeVisible();
    await expect(frame.getByRole("link", { name: "Home" })).toBeVisible();
    await expect(frame.getByRole("button", { name: "Export report" })).toBeVisible();
  });

  for (const state of STATES) {
    test(`shows the page title on a full page load in the ${state} state`, async ({ page }) => {
      await page.goto(`/gallery/report-page/preview?state=${state}`);

      await expect(page.getByRole("heading", { name: "Price list report", level: 1 })).toBeVisible();
    });
  }

  test("writes the state into the page address and opens on the state in it", async ({ page }) => {
    await page.goto("/gallery/report-page");

    await page.getByRole("button", { name: "Empty", exact: true }).click();
    await expect(page).toHaveURL(/state=empty/);

    await page.goto("/gallery/report-page?state=worst-case");
    await expect(page.getByRole("button", { name: "Worst case", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("the states", () => {
  test("loading names the report and keeps the page title", async ({ page }) => {
    await page.goto("/gallery/report-page?state=loading");
    const frame = previewFrame(page);

    await expect(frame.locator("s-text", { hasText: "Loading report" })).toBeVisible();
    await expect(frame.getByRole("heading", { name: "Price list report", level: 1 })).toBeVisible();
  });

  test("updating keeps the old numbers and says the report is updating", async ({ page }) => {
    await page.goto("/gallery/report-page?state=updating");
    const frame = previewFrame(page);

    await expect(frame.getByText("Updating the report")).toBeVisible();
    await expect(frame.getByText("Customers 48")).toBeVisible();
    await expect(frame.getByText("Loading report")).toHaveCount(0);
  });

  test("an empty range names the period and offers the last 90 days", async ({ page }) => {
    await page.goto("/gallery/report-page?state=empty");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { name: "No price lists in the last 30 days" })).toBeVisible();
    await expect(frame.getByText("Try a longer range")).toBeVisible();

    await frame.getByRole("button", { name: "Show the last 90 days" }).click();

    await expect(frame.getByRole("heading", { name: "No price lists in the last 90 days" })).toBeVisible();
    await expect(frame.getByRole("button", { name: "Show the last 90 days" })).toHaveCount(0);
  });

  test("a failed report offers Retry, and Retry loads the numbers", async ({ page }) => {
    await page.goto("/gallery/report-page?state=failed");
    const frame = previewFrame(page);

    await expect(frame.getByText("Report couldn’t be loaded")).toBeVisible();
    await expect(page.getByText("Press Retry.")).toBeVisible();

    await frame.getByRole("button", { name: "Retry" }).click();

    await expect(frame.getByText("Customers 48")).toBeVisible();
  });

  test("keeps the totals when the breakdown failed, and Retry loads the rows", async ({ page }) => {
    await page.goto("/gallery/report-page?state=breakdown-failed");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { name: "Price lists", exact: true })).toBeVisible();
    await expect(frame.getByText("Breakdown couldn’t be loaded")).toBeVisible();
    await expect(frame.locator("s-table")).toHaveCount(0);

    await frame.getByRole("button", { name: "Retry" }).click();

    await expect(frame.getByText("Customers 48")).toBeVisible();
    await expect(frame.locator("s-table")).toBeVisible();
  });

  test("worst case keeps a long name, a rate of 0 and a very large count on the page", async ({ page }) => {
    await page.goto("/gallery/report-page?state=worst-case");
    const frame = previewFrame(page);

    await expect(frame.getByText(/northern territories/)).toBeVisible();
    await expect(frame.getByText("0%", { exact: true })).toBeVisible();
    await expect(frame.getByText("1,000,000")).toBeVisible();
    await expect(frame.getByText(/Price list name including the region/)).toBeVisible();
  });

  test("changing the range keeps the old numbers until the new ones arrive", async ({ page }) => {
    await page.goto("/gallery/report-page");
    const frame = previewFrame(page);

    await frame.getByRole("combobox", { name: "Range" }).selectOption({ label: "Last 7 days" });

    await expect(frame.getByText("Customers 9")).toBeVisible();
    await expect(frame.getByText("Updating the report")).toHaveCount(0);
  });

  test("custom opens a date range picker", async ({ page }) => {
    await page.goto("/gallery/report-page");
    const frame = previewFrame(page);

    await frame.getByRole("combobox", { name: "Range" }).selectOption({ label: "Custom" });

    // The field host is display:contents. The input inside is a combobox named by its label.
    await expect(frame.getByRole("combobox", { name: "Start date" })).toBeVisible();
    await expect(frame.getByRole("combobox", { name: "End date" })).toBeVisible();
  });
});

test.describe("the width switch", () => {
  test("narrows the preview to a phone and still shows the report title", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto("/gallery/report-page");
    const iframe = page.getByTestId("preview-iframe");
    expect((await iframe.boundingBox())?.width ?? 0).toBeGreaterThan(700);

    await page.getByRole("button", { name: "Mobile", exact: true }).click();

    await expect.poll(async () => (await iframe.boundingBox())?.width).toBe(375);
    await expect(previewFrame(page).getByRole("heading", { name: "Price list report", level: 1 })).toBeVisible();
    await expect(previewFrame(page).getByText("Customers 48")).toBeVisible();
  });
});
