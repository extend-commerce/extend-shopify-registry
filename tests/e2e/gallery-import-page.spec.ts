import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const STATES = [
  "no-file",
  "wrong-type",
  "too-large",
  "ready",
  "uploading",
  "running-unknown",
  "running",
  "all-imported",
  "some-failed",
  "all-failed",
  "job-failed",
  "progress-unavailable",
  "worst-case",
] as const;

function previewFrame(page: Page): FrameLocator {
  return page.frameLocator('iframe[title="Import page preview"]');
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

test.describe("the gallery index", () => {
  test("lists the import page template and opens it", async ({ page }) => {
    await page.goto("/gallery");

    await page.getByRole("link", { name: /Import page/ }).click();

    await expect(page).toHaveURL(/\/gallery\/import-page/);
    await expect(page.getByRole("heading", { name: "Import page", level: 1 })).toBeVisible();
  });
});

test.describe("the import page preview", () => {
  test("shows the page heading, the file requirements and the frame nav", async ({ page }) => {
    await page.goto("/gallery/import-page");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { name: "Import price lists", level: 1 })).toBeVisible();
    await expect(frame.getByText("Upload a CSV with a name, a currency, and a percent off for each list")).toBeVisible();
    await expect(frame.getByText("No price list file yet")).toBeVisible();
    await expect(page.getByTestId("preview-frame").locator("li", { hasText: "Price lists" })).toHaveClass(
      /font-\(--es-font-weight-medium\)/,
    );
  });

  for (const state of STATES) {
    test(`shows the page title on a full page load in the ${state} state`, async ({ page }) => {
      await page.goto(`/gallery/import-page/preview?state=${state}`);

      await expect(page.getByRole("heading", { name: "Import price lists", level: 1 })).toBeVisible();
    });
  }

  test("the gallery script draws the drop zone and the progress bar", async ({ page }) => {
    await page.goto("/gallery/import-page/preview?state=no-file");

    // The hosts use display:contents, so the drawn control is the shadow content, not the host box.
    await page.waitForFunction(() => customElements.get("s-drop-zone") !== undefined && customElements.get("s-progress") !== undefined);
    await expect(page.getByText("Add files")).toBeVisible();
    await expect(page.getByText("Accepts .csv")).toBeVisible();

    await page.goto("/gallery/import-page/preview?state=running");
    await page.waitForFunction(() => {
      const bar = document.querySelector("s-progress");
      return bar instanceof HTMLElement && "value" in bar && bar.value === 40 && bar.max === 200;
    });
    await expect(page.getByText("40 of 200 price lists")).toBeVisible();
  });
});

test.describe("the states", () => {
  test("a file of the wrong type and a file that is too large name the fix", async ({ page }) => {
    await page.goto("/gallery/import-page?state=wrong-type");
    const frame = previewFrame(page);

    await expect(frame.getByText("That file isn’t a CSV. Choose a .csv file.")).toBeVisible();

    await page.goto("/gallery/import-page?state=too-large");
    await expect(previewFrame(page).getByText("Choose a CSV under 15 megabytes.")).toBeVisible();
    await expect(previewFrame(page).getByRole("button", { name: "Start import" })).toHaveCount(0);
  });

  test("Start import moves a ready file to the upload, which asks the merchant to stay", async ({ page }) => {
    await page.goto("/gallery/import-page?state=ready");
    const frame = previewFrame(page);

    await frame.getByRole("button", { name: "Start import" }).click();

    await expect(frame.locator("s-text", { hasText: "Uploading price list CSV" })).toBeVisible();
    await expect(frame.getByText("Stay on this page until the upload finishes")).toBeVisible();
  });

  test("an unknown total uses a spinner, and known counts use the progress bar", async ({ page }) => {
    await page.goto("/gallery/import-page?state=running-unknown");
    const frame = previewFrame(page);

    await expect(frame.locator("s-text", { hasText: "Importing price lists" })).toBeVisible();
    await expect(frame.getByText("Closing this page doesn’t stop the import")).toBeVisible();
    await expect(frame.locator("s-progress")).toHaveCount(0);
    await expect(frame.locator("s-spinner")).toHaveCount(1);

    await page.goto("/gallery/import-page?state=running");
    await expect(previewFrame(page).getByText("40 of 200 price lists")).toBeVisible();
    await expect(previewFrame(page).locator("s-progress")).toHaveCount(1);
    await expect(previewFrame(page).locator("s-spinner")).toHaveCount(0);
  });

  test("a clean finish names the count and has no error table", async ({ page }) => {
    await page.goto("/gallery/import-page?state=all-imported");
    const frame = previewFrame(page);

    await expect(frame.getByText("200 price lists imported")).toBeVisible();
    await expect(frame.locator("s-banner")).toHaveCount(0);
    await expect(frame.locator("s-table")).toHaveCount(0);
  });

  test("some failed rows stay on the page, one banner, and the table pages them", async ({ page }) => {
    await page.goto("/gallery/import-page?state=some-failed");
    const frame = previewFrame(page);

    await expect(frame.getByText("160 price lists imported")).toBeVisible();
    await expect(frame.getByText("40 rows need a fix. Nothing was imported for those rows.")).toBeVisible();
    await expect(frame.locator("s-banner")).toHaveCount(1);
    await expect(frame.locator("s-table-body s-table-row")).toHaveCount(10);

    await frame.getByRole("button", { name: "Go to next page" }).click();

    await expect(frame.getByText("Enter a percent from 0 to 100")).toBeVisible();
  });

  test("every row failed is not the same message as the job failing", async ({ page }) => {
    await page.goto("/gallery/import-page?state=all-failed");
    const frame = previewFrame(page);

    await expect(frame.getByText("No price lists imported")).toBeVisible();
    await expect(frame.getByText("Nothing was imported.")).toBeVisible();
    await expect(frame.getByText("Price lists couldn’t be imported")).toHaveCount(0);

    await page.goto("/gallery/import-page?state=job-failed");
    await expect(previewFrame(page).getByText("Price lists couldn’t be imported")).toBeVisible();
    await previewFrame(page).getByRole("button", { name: "Try again" }).click();
    await expect(previewFrame(page).getByText("No price list file yet")).toBeVisible();
  });

  test("a lost connection says the progress can’t be shown, and checking again shows the running job", async ({ page }) => {
    await page.goto("/gallery/import-page?state=progress-unavailable");
    const frame = previewFrame(page);

    await expect(frame.getByText("Import progress can’t be shown")).toBeVisible();
    await expect(frame.getByText("The import is still running")).toBeVisible();
    await expect(frame.getByText("couldn’t be imported")).toHaveCount(0);
    await expect(frame.getByText(/failed/i)).toHaveCount(0);

    await frame.getByRole("button", { name: "Check progress" }).click();

    await expect(frame.getByText("40 of 200 price lists")).toBeVisible();
    await expect(frame.getByText("Closing this page doesn’t stop the import")).toBeVisible();
  });

  test("the worst case pages thousands of rows and keeps a long cell on the first page", async ({ page }) => {
    await page.goto("/gallery/import-page?state=worst-case");
    const frame = previewFrame(page);

    await expect(frame.getByText("12,345 price lists imported")).toBeVisible();
    await expect(frame.getByText("2,500 rows need a fix")).toBeVisible();
    await expect(frame.locator("s-table-body s-table-row")).toHaveCount(10);
    await expect(frame.getByText("PercentOffValueThatIsNotANumberAndRunsOnWithoutASpaceSoTheCellMustWrapOnANarrowPage")).toBeVisible();
  });

  test("writes the state into the page address", async ({ page }) => {
    await page.goto("/gallery/import-page");

    await page.getByRole("button", { name: "Running", exact: true }).click();

    await expect(page).toHaveURL(/state=running/);
    await expect(page.getByRole("button", { name: "Running", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("both widths", () => {
  test("the running counts and the row errors stay reachable on mobile", async ({ page }) => {
    await page.goto("/gallery/import-page?state=running&width=mobile");
    const frame = previewFrame(page);

    await expect(frame.getByText("40 of 200 price lists")).toBeVisible();
    const counts = await frame.getByText("40 of 200 price lists").boundingBox();
    const frameBox = await page.locator('iframe[title="Import page preview"]').boundingBox();
    expect((counts?.x ?? 0) + (counts?.width ?? 0)).toBeLessThanOrEqual((frameBox?.x ?? 0) + (frameBox?.width ?? 0) + 1);

    await page.goto("/gallery/import-page?state=some-failed&width=mobile");
    await expect(previewFrame(page).getByText("Enter a currency this shop sells in").first()).toBeVisible();
  });
});

test.describe("the copy buttons", () => {
  test("the agent prompt names the import page", async ({ page }) => {
    await page.goto("/gallery/import-page");

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('get_template with name "import-page"');
  });
});
