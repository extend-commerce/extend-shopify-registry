import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const STATES = [
  "no-file",
  "wrong-type",
  "too-large",
  "ready",
  "uploading",
  "running-unknown",
  "running",
  "canceling",
  "canceled",
  "all-imported",
  "some-failed",
  "all-failed",
  "job-failed",
  "job-failed-nothing",
  "job-failed-unknown",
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
    await expect(frame.getByText("No price list file yet")).toHaveCount(0);
    await expect(frame.getByRole("button", { name: "Download sample CSV" })).toHaveCount(1);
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
  test("a rejected file is named in the error and not shown as if it were chosen", async ({ page }) => {
    await page.goto("/gallery/import-page?state=wrong-type");
    const frame = previewFrame(page);

    await expect(frame.getByText("prices.pdf isn’t a CSV. Choose a .csv file.")).toBeVisible();
    await expect(frame.locator("s-text", { hasText: "prices.pdf" })).toHaveCount(0);

    await page.goto("/gallery/import-page?state=too-large");
    await expect(previewFrame(page).getByText("wholesale-prices.csv is too large. Choose a CSV under 15 megabytes.")).toBeVisible();
    await expect(previewFrame(page).getByRole("button", { name: "Start import" })).toHaveCount(0);
  });

  test("a ready file shows as the chosen file, can be changed, and starts the upload", async ({ page }) => {
    await page.goto("/gallery/import-page?state=ready");
    const frame = previewFrame(page);

    await expect(frame.getByText("Chosen file")).toBeVisible();
    await expect(frame.getByText("wholesale-prices.csv")).toBeVisible();
    await expect(frame.locator("s-drop-zone")).toHaveCount(0);

    await frame.getByRole("button", { name: "Change file" }).click();
    await expect(frame.locator("s-drop-zone")).toHaveCount(1);

    await page.goto("/gallery/import-page?state=ready");
    await previewFrame(page).getByRole("button", { name: "Start import" }).click();

    await expect(previewFrame(page).locator("s-text", { hasText: "Uploading price list CSV" })).toBeVisible();
    await expect(previewFrame(page).getByText("Stay on this page until the upload finishes")).toBeVisible();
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

  test("Cancel import shows a cancelling moment, then what was imported before it stopped", async ({ page }) => {
    await page.goto("/gallery/import-page?state=running");
    const frame = previewFrame(page);

    await frame.getByRole("button", { name: "Cancel import" }).click();

    await expect(frame.getByRole("heading", { name: "Canceling" })).toBeVisible();
    await expect(frame.getByText("Price lists already imported stay imported")).toBeVisible();
    await expect(frame.getByRole("button", { name: "Cancel import" })).toHaveCount(0);

    await expect(frame.getByText("Import canceled")).toBeVisible();
    await expect(frame.getByText("40 price lists were imported before the import stopped, and they stay imported")).toBeVisible();
    await expect(frame.getByRole("link", { name: "View price lists" })).toBeVisible();
    await frame.getByRole("button", { name: "Import another file" }).click();
    await expect(frame.locator("s-drop-zone")).toHaveCount(1);
  });

  test("a clean finish names the count, has no error table and has a way on", async ({ page }) => {
    await page.goto("/gallery/import-page?state=all-imported");
    const frame = previewFrame(page);

    await expect(frame.getByText("200 price lists imported")).toBeVisible();
    await expect(frame.locator("s-banner")).toHaveCount(0);
    await expect(frame.locator("s-table")).toHaveCount(0);
    await expect(frame.getByRole("link", { name: "View price lists" })).toHaveAttribute("href", "#price-lists");

    await frame.getByRole("button", { name: "Import another file" }).click();
    await expect(frame.locator("s-drop-zone")).toHaveCount(1);
  });

  test("some failed rows stay on the page, one banner, varied rows, and the action is Upload fixed file", async ({ page }) => {
    await page.goto("/gallery/import-page?state=some-failed");
    const frame = previewFrame(page);

    await expect(frame.getByText("160 price lists imported")).toBeVisible();
    await expect(frame.getByText("40 rows need a fix. Nothing was imported for those rows.")).toBeVisible();
    await expect(frame.locator("s-banner")).toHaveCount(1);
    await expect(frame.locator("s-table-body s-table-row")).toHaveCount(10);
    await expect(frame.getByRole("button", { name: "Try again" })).toHaveCount(0);
    const firstRowNumber = await frame.locator("s-table-body s-table-row").first().locator("s-table-cell").first().innerText();
    expect(Number(firstRowNumber)).toBeGreaterThan(10);

    await frame.getByRole("button", { name: "Go to next page" }).click();
    await expect(frame.locator("s-table-body s-table-row")).toHaveCount(10);

    await frame.getByRole("button", { name: "Upload fixed file" }).click();
    await expect(frame.locator("s-drop-zone")).toHaveCount(1);
  });

  test("every row failed is not the same message as the job stopping", async ({ page }) => {
    await page.goto("/gallery/import-page?state=all-failed");
    const frame = previewFrame(page);

    await expect(frame.getByText("No price lists imported")).toBeVisible();
    await expect(frame.getByText("Nothing was imported.")).toBeVisible();
    await expect(frame.getByText("The import stopped")).toHaveCount(0);
  });

  test("a stopped job says what went in, never blames the connection, and Try again runs the same file", async ({ page }) => {
    await page.goto("/gallery/import-page?state=job-failed");
    const frame = previewFrame(page);

    await expect(frame.getByText("The import stopped")).toBeVisible();
    await expect(frame.getByText("80 price lists were imported before the import stopped")).toBeVisible();
    await expect(frame.getByText(/connection|couldn’t be imported/)).toHaveCount(0);
    await expect(frame.locator("s-table-body s-table-row")).toHaveCount(3);

    await frame.getByRole("button", { name: "Try again" }).click();
    await expect(frame.locator("s-text", { hasText: "Importing price lists" })).toBeVisible();

    await page.goto("/gallery/import-page?state=job-failed-nothing");
    await expect(previewFrame(page).getByText("Nothing was imported")).toBeVisible();

    await page.goto("/gallery/import-page?state=job-failed-unknown");
    await expect(previewFrame(page).getByText("Check the price lists before you try again")).toBeVisible();
    await expect(previewFrame(page).getByText(/connection|couldn’t be imported/)).toHaveCount(0);
  });

  test("a lost connection says the import may still be running, and checking again shows the running job", async ({ page }) => {
    await page.goto("/gallery/import-page?state=progress-unavailable");
    const frame = previewFrame(page);

    await expect(frame.getByText("Import progress can’t be shown")).toBeVisible();
    await expect(frame.getByText("The import may still be running. It doesn’t need this page open.")).toBeVisible();
    await expect(frame.getByText("is still running")).toHaveCount(0);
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
  test("the running counts stay inside the frame on mobile", async ({ page }) => {
    await page.goto("/gallery/import-page?state=running&width=mobile");
    const frame = previewFrame(page);

    await expect(frame.getByText("40 of 200 price lists")).toBeVisible();
    const counts = await frame.getByText("40 of 200 price lists").boundingBox();
    const frameBox = await page.locator('iframe[title="Import page preview"]').boundingBox();
    expect((counts?.x ?? 0) + (counts?.width ?? 0)).toBeLessThanOrEqual((frameBox?.x ?? 0) + (frameBox?.width ?? 0) + 1);
  });

  for (const width of ["desktop", "mobile"] as const) {
    test(`the worst case wraps the problem and the fix so nothing is cut off at ${width} width`, async ({ page }) => {
      await page.goto(`/gallery/import-page?state=worst-case&width=${width}`);
      const frame = previewFrame(page);
      const frameBox = await page.locator('iframe[title="Import page preview"]').boundingBox();
      const frameRight = (frameBox?.x ?? 0) + (frameBox?.width ?? 0);

      await expect(frame.locator("s-table-body s-table-row").nth(2)).toBeVisible();
      for (const cell of await frame.locator("s-table-body s-table-row").nth(2).locator("s-table-cell > div").all()) {
        const box = await cell.boundingBox();
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(frameRight + 1);
        expect(box?.height ?? 0).toBeGreaterThan(30);
      }
      const scroll = await frame.locator("s-table").evaluate((table) => {
        const box = table.shadowRoot?.querySelector("s-internal-scroll-box");
        const inner = box?.shadowRoot?.querySelector("[class*=scroll]") ?? box;
        return { scrollWidth: (inner as HTMLElement | null)?.scrollWidth ?? 0, clientWidth: (inner as HTMLElement | null)?.clientWidth ?? 0 };
      });
      expect(scroll.scrollWidth).toBeLessThanOrEqual(scroll.clientWidth + 1);
    });
  }

  test("the row number lines up with its header on the left", async ({ page }) => {
    await page.goto("/gallery/import-page?state=some-failed");
    const frame = previewFrame(page);
    await expect(frame.locator("s-table-body s-table-row")).toHaveCount(10);

    const lefts = await frame.locator("s-table").evaluate((table) => {
      const textLeft = (element: Element | null): number => {
        if (!element) return -1;
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect().left;
      };
      return {
        header: textLeft(table.querySelector("s-table-header")),
        cell: textLeft(table.querySelector("s-table-body s-table-cell")),
      };
    });

    expect(Math.abs(lefts.header - lefts.cell)).toBeLessThanOrEqual(4);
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
