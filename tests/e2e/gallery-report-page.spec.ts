import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const STATES = ["data", "loading", "updating", "empty", "failed", "breakdown-failed", "worst-case"] as const;

async function chooseDate(frame: FrameLocator, label: string, isoDate: string): Promise<void> {
  const field = frame.getByRole("combobox", { name: label });
  await field.click();
  await field.fill(isoDate);
  await field.press("Enter");
  await field.press("Tab");
}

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
    await expect(frame.locator("s-table-row", { hasText: "Total" }).getByText("48", { exact: true })).toBeVisible();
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

test.describe("page errors", () => {
  for (const state of STATES) {
    for (const width of ["desktop", "mobile"] as const) {
      test(`raises no page error in the ${state} state at ${width} width`, async ({ page }) => {
        const pageErrors: string[] = [];
        page.on("pageerror", (error) => pageErrors.push(error.message));

        await page.goto(`/gallery/report-page/preview?state=${state}&width=${width}`);
        await expect(page.getByRole("heading", { name: "Price list report", level: 1 })).toBeVisible();
        await page.waitForTimeout(500);

        expect(pageErrors).toEqual([]);
      });
    }
  }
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
    await expect(frame.locator("s-table-row", { hasText: "Total" }).getByText("48", { exact: true })).toBeVisible();
    await expect(frame.getByText("Loading report")).toHaveCount(0);
  });

  test("an empty range names the period and offers the last 90 days", async ({ page }) => {
    await page.goto("/gallery/report-page?state=empty");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { name: "No price list activity in the last 30 days" })).toBeVisible();
    await expect(frame.getByText("Try a longer range")).toBeVisible();

    await frame.getByRole("button", { name: "Show the last 90 days" }).click();

    await expect(frame.getByRole("heading", { name: "No price list activity in the last 90 days" })).toBeVisible();
    await expect(frame.getByRole("button", { name: "Show the last 90 days" })).toHaveCount(0);
  });

  test("a failed report offers Retry, and Retry loads the numbers", async ({ page }) => {
    await page.goto("/gallery/report-page?state=failed");
    const frame = previewFrame(page);

    await expect(frame.getByText("Report couldn’t be loaded")).toBeVisible();
    await expect(page.getByText("Press Retry.")).toBeVisible();

    await frame.getByRole("button", { name: "Retry" }).click();

    await expect(frame.locator("s-table-row", { hasText: "Total" }).getByText("48", { exact: true })).toBeVisible();
  });

  test("keeps the totals when the breakdown failed, and Retry loads the rows", async ({ page }) => {
    await page.goto("/gallery/report-page?state=breakdown-failed");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { name: "Price lists", exact: true })).toBeVisible();
    await expect(frame.getByText("Breakdown couldn’t be loaded")).toBeVisible();
    await expect(frame.locator("s-table")).toHaveCount(0);

    await frame.getByRole("button", { name: "Retry" }).click();

    await expect(frame.locator("s-table-row", { hasText: "Total" }).getByText("48", { exact: true })).toBeVisible();
    await expect(frame.locator("s-table")).toBeVisible();
  });

  test("worst case keeps a long name readable in full, a rate with no change badge and a very large count on the page", async ({ page }) => {
    await page.goto("/gallery/report-page?state=worst-case");
    const frame = previewFrame(page);

    await expect(frame.getByText(/northern territories/)).toBeVisible();
    await expect(frame.getByText("31%", { exact: true })).toBeVisible();
    await expect(frame.getByText("1,000,000")).toBeVisible();
    await expect(frame.getByText(/Price list name including the region/)).toBeVisible();
  });

  test("worst case wraps a long name on a phone, so it is read in full and nothing scrolls sideways", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/gallery/report-page/preview?state=worst-case");

    const name = page.locator("s-table-cell", { hasText: /northern territories/ });
    await expect(name).toBeVisible();
    // The cell host has no box of its own, so measure the text it holds.
    const textHeight = await name.evaluate((cell) => {
      const range = document.createRange();
      range.selectNodeContents(cell);
      return range.getBoundingClientRect().height;
    });
    expect(textHeight).toBeGreaterThan(40);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
    await expect(page.locator("s-table-row", { hasText: "Total" }).getByText("1,000,325", { exact: true })).toBeVisible();
  });

  test("changing the range keeps the old numbers until the new ones arrive", async ({ page }) => {
    await page.goto("/gallery/report-page");
    const frame = previewFrame(page);

    await frame.getByRole("combobox", { name: "Range" }).selectOption({ label: "Last 7 days" });

    await expect(frame.locator("s-table-row", { hasText: "Total" }).getByText("9", { exact: true })).toBeVisible();
    await expect(frame.getByText("Updating the report")).toHaveCount(0);
  });

  test("custom opens a date range picker", async ({ page }) => {
    await page.goto("/gallery/report-page");
    const frame = previewFrame(page);

    await frame.getByRole("combobox", { name: "Range" }).selectOption({ label: "Custom" });

    // The field host is display:contents. The input inside is a combobox named by its label.
    await expect(frame.getByRole("combobox", { name: "Start date" })).toBeVisible();
    await expect(frame.getByRole("combobox", { name: "End date" })).toBeVisible();
    await expect(frame.locator("s-table-row", { hasText: "Total" }).getByText("48", { exact: true })).toBeVisible();
  });

  test("a custom range with the end before the start shows why and keeps the numbers", async ({ page }) => {
    await page.goto("/gallery/report-page");
    const frame = previewFrame(page);
    await frame.getByRole("combobox", { name: "Range" }).selectOption({ label: "Custom" });

    await chooseDate(frame, "Start date", "2026-03-31");
    await chooseDate(frame, "End date", "2026-03-01");

    await expect(frame.getByText("End date can’t be before the start date")).toBeVisible();
    await expect(frame.locator("s-table-row", { hasText: "Total" }).getByText("48", { exact: true })).toBeVisible();

    await chooseDate(frame, "End date", "2026-04-02");

    await expect(frame.getByText("End date can’t be before the start date")).toHaveCount(0);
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
    await expect(previewFrame(page).getByText("Total")).toBeVisible();
  });
});
