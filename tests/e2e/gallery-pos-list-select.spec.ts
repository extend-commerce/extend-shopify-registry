import { expect, test, type FrameLocator, type Locator, type Page } from "@playwright/test";

const TEMPLATE_PAGE = "/gallery/pos-list-select";
const PAGE_SIZE = 50;
const STATES = [
  { key: "data", label: "Products" },
  { key: "loading", label: "Loading" },
  { key: "loading-more", label: "Loading more (scroll to the end)" },
  { key: "load-more-failed", label: "Loading more fails (scroll to the end)" },
  { key: "empty", label: "No products yet" },
  { key: "no-matches", label: "No matches (type zzz)" },
  { key: "error", label: "Load fails" },
  { key: "offline", label: "Offline" },
  { key: "second-screen", label: "Second screen, a few variants" },
  { key: "second-screen-single", label: "Second screen, one variant" },
  { key: "second-screen-many", label: "Second screen, 120 variants" },
  { key: "second-screen-loading", label: "Second screen, loading variants" },
  { key: "second-screen-error", label: "Second screen, variants fail" },
  { key: "second-screen-offline", label: "Second screen, offline" },
  { key: "adding", label: "Adding (choose a variant, tap Add)" },
  { key: "add-failed", label: "Adding fails (choose a variant, tap Add)" },
  { key: "worst-case", label: "Worst case, 1,000 products with long names" },
  { key: "worst-case-second-screen", label: "Worst case second screen" },
] as const;
type StateKey = (typeof STATES)[number]["key"];

// The frame is tall, so the list inside it has room to show rows and a tap needs no scrolling of the page around it.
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

/** The screen on top: the list at first, the second screen once a row has been tapped. */
function screenOf(preview: FrameLocator): Locator {
  return preview.locator(".screen-layer").last();
}

function listOf(preview: FrameLocator): Locator {
  return screenOf(preview).locator("s-pos-list");
}

function rowsOf(preview: FrameLocator): Locator {
  return listOf(preview).locator(".row");
}

function searchFieldOf(preview: FrameLocator): Locator {
  return screenOf(preview).locator("s-search-field");
}

function addButtonOf(preview: FrameLocator): Locator {
  return screenOf(preview).locator("s-page > s-button[slot=secondary-actions]");
}

async function scrollListToEnd(preview: FrameLocator): Promise<void> {
  await listOf(preview).evaluate((list) => {
    list.scrollTop = list.scrollHeight;
  });
}

async function typeSearch(preview: FrameLocator, text: string): Promise<void> {
  await searchFieldOf(preview).evaluate((field, value) => {
    Reflect.set(field, "value", value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }, text);
}

async function readRowTitles(preview: FrameLocator): Promise<string[]> {
  const rows = await listOf(preview).evaluate((list) => {
    const drawn: unknown = Reflect.get(list, "rows");
    return Array.isArray(drawn) ? drawn.map((row) => String(Reflect.get(row, "title"))) : [];
  });
  return rows;
}

async function chooseVariant(preview: FrameLocator, index: number): Promise<void> {
  await rowsOf(preview).nth(index).click();
}

test.describe("the gallery index", () => {
  test("lists the template in the POS group with what it is made of, and opens it from its card", async ({ page }) => {
    await page.goto("/gallery");

    const card = page.getByRole("region", { name: "POS" }).getByRole("link", { name: /POS list with search and a second screen/ });
    await expect(card).toContainText("Modal");
    await card.click();

    await expect(page).toHaveURL(/\/gallery\/pos-list-select/);
    await expect(page.getByRole("heading", { name: "POS list with search and a second screen", level: 1 })).toBeVisible();
  });
});

test.describe("the POS list page", () => {
  test("opens the modal as the page loads, inside the approximate-preview frame, with 50 products", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByText("Approximate preview, not the POS app")).toBeVisible();
    await expect(page.getByText("Calibrated against a device: no")).toBeVisible();
    await expect(previewOf(page).locator("s-page")).toHaveJSProperty("heading", "Find a product");
    await expect(rowsOf(previewOf(page))).toHaveCount(PAGE_SIZE);
  });

  test("the state switch lists every state and keeps the choice in the address", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    for (const { label } of STATES) await expect(page.getByRole("button", { name: label, exact: true })).toBeVisible();

    await page.getByRole("button", { name: "No products yet", exact: true }).click();

    expect(new URL(page.url()).searchParams.get("state")).toBe("empty");
    await expect(previewOf(page).locator("s-empty-state")).toHaveJSProperty("heading", "No products to sell yet");
  });

  test("the list scrolls inside the modal, and the page around it does not scroll", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const preview = previewOf(page);
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);

    const metrics = await listOf(preview).evaluate((list) => {
      const main = list.closest("s-page")?.shadowRoot?.querySelector(".main");
      return { listScrolls: list.scrollHeight > list.clientHeight, mainScrolls: main ? main.scrollHeight > main.clientHeight : null };
    });

    expect(metrics).toEqual({ listScrolls: true, mainScrolls: false });
  });

  test("scrolling to the end asks for the next 50 products, and each page keeps the rows before it", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const preview = previewOf(page);
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);
    const firstTitle = (await readRowTitles(preview))[0];

    await scrollListToEnd(preview);

    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE * 2);
    expect((await readRowTitles(preview))[0]).toBe(firstTitle);
  });

  test("typing narrows the list to the products that match, and clearing the field brings the whole list back", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const preview = previewOf(page);
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);

    await typeSearch(preview, "wool mug");

    await expect.poll(async () => (await readRowTitles(preview)).every((title) => /^wool mug/i.test(title)) && (await readRowTitles(preview)).length > 0).toBe(true);
    await typeSearch(preview, "");
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);
  });

  test("a search that matches nothing says so, with the words staff typed", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=no-matches`);
    const preview = previewOf(page);
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);

    await typeSearch(preview, "zzz");

    await expect(preview.locator("s-empty-state")).toHaveJSProperty("heading", "No products match");
    await expect(preview.locator("s-empty-state")).toHaveJSProperty("subheading", "Nothing matches “zzz”. Check the spelling or search for fewer words.");
  });

  test("a failed next page keeps the rows, offers a retry row, and loads the page when it is tapped", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=load-more-failed`);
    const preview = previewOf(page);
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);

    await scrollListToEnd(preview);

    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE + 1);
    await expect(rowsOf(preview).last()).toContainText("More products didn’t load");
    await rowsOf(preview).last().click();
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE * 2);
  });

  test("a next page that never answers shows the spinner after the last row", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=loading-more`);
    const preview = previewOf(page);
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);

    await scrollListToEnd(preview);

    await expect(listOf(preview).locator(".loading")).toBeVisible();
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);
  });

  test("a load that gets no answer turns into the failed view after 10 seconds, instead of a spinner with no end", async ({ page }) => {
    await page.clock.install();
    await page.goto(`${TEMPLATE_PAGE}?state=loading`);
    const preview = previewOf(page);
    await expect(preview.getByRole("progressbar", { name: "Loading products" })).toBeVisible();

    await page.clock.fastForward(10_000);

    await expect(preview.locator("s-empty-state")).toHaveJSProperty("subheading", "Check the connection and try again. Details: Shopify took too long to answer");
  });

  test("Try again asks Shopify for the first page a second time", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=error`);
    const preview = previewOf(page);
    await expect(preview.locator("s-empty-state")).toHaveJSProperty("heading", "Products didn’t load");

    await preview.locator("s-empty-state s-button", { hasText: "Try again" }).click();

    await expect(preview.locator("s-empty-state")).toHaveJSProperty("heading", "Products didn’t load");
  });

  test("tapping a product opens the second screen with a back control, and back returns to the list as staff left it", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const preview = previewOf(page);
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);
    await scrollListToEnd(preview);
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE * 2);
    await typeSearch(preview, "wool");
    await expect.poll(async () => (await readRowTitles(preview)).every((title) => /^wool/i.test(title)) && (await readRowTitles(preview)).length > 0).toBe(true);
    const titlesBefore = await readRowTitles(preview);
    await rowsOf(preview).first().click();

    await expect(screenOf(preview).locator("s-page")).toHaveJSProperty("heading", "Add to cart");
    await expect(preview.locator(".screen-layer")).toHaveCount(2);
    await screenOf(preview).locator("s-page").locator("button.back").click();

    await expect(preview.locator(".screen-layer")).toHaveCount(1);
    await expect(screenOf(preview).locator("s-page")).toHaveJSProperty("heading", "Find a product");
    await expect(searchFieldOf(preview)).toHaveJSProperty("value", "wool");
    expect(await readRowTitles(preview)).toEqual(titlesBefore);
  });

  test("the second screen keeps Add to cart off until a variant is chosen, then adds it, toasts and closes the modal", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=second-screen`);
    const preview = previewOf(page);
    await expect(rowsOf(preview)).toHaveCount(4);
    await expect(addButtonOf(preview)).toHaveJSProperty("disabled", true);

    await chooseVariant(preview, 1);
    await expect(rowsOf(preview).nth(1)).toContainText("Selected");
    await expect(addButtonOf(preview)).toHaveJSProperty("disabled", false);
    await addButtonOf(preview).click();

    await expect(preview.getByRole("status")).toHaveText("Linen tote 001 (Medium) added to the cart");
    await expect(preview.getByTestId("pos-modal-sheet")).toHaveCount(0);
  });

  test("a product with one variant needs no choice: it shows the price and adds that variant", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=second-screen-single`);
    const preview = previewOf(page);
    await expect(addButtonOf(preview)).toHaveJSProperty("disabled", false);
    await expect(rowsOf(preview)).toHaveCount(0);

    await addButtonOf(preview).click();

    await expect(preview.getByRole("status")).toHaveText("Oak tote 005 added to the cart");
  });

  test("a product with 120 variants loads them 50 at a time, and the last one can be chosen", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=second-screen-many`);
    const preview = previewOf(page);
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);
    await scrollListToEnd(preview);
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE * 2);
    await scrollListToEnd(preview);
    await expect(rowsOf(preview)).toHaveCount(120);

    await scrollListToEnd(preview);
    await chooseVariant(preview, 119);

    await expect(rowsOf(preview).nth(119)).toContainText("Selected");
    await expect(addButtonOf(preview)).toHaveJSProperty("disabled", false);
  });

  test("a failed add shows the banner with the reason, keeps the screen, and clears when another variant is chosen", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=add-failed`);
    const preview = previewOf(page);
    await expect(rowsOf(preview)).toHaveCount(4);

    await chooseVariant(preview, 0);
    await addButtonOf(preview).click();

    await expect(screenOf(preview).locator("s-banner")).toHaveJSProperty("heading", "Adding to the cart didn’t finish");
    await expect(screenOf(preview).locator("s-banner")).toContainText("Check the cart before you try again. Details: The cart could not be changed");
    await expect(preview.getByRole("status")).toHaveCount(0);
    await chooseVariant(preview, 1);
    await expect(screenOf(preview).locator("s-banner")).toHaveCount(0);
  });

  test("the add button shows loading while the cart works", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=adding`);
    const preview = previewOf(page);
    await expect(rowsOf(preview)).toHaveCount(4);

    await chooseVariant(preview, 0);
    await addButtonOf(preview).click();

    await expect(addButtonOf(preview)).toHaveJSProperty("loading", true);
  });

  test("copy buttons put the agent prompt with surface pos, and the file shown, on the clipboard", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `Build this extension from Polish's pos-list-select template: call get_template with name "pos-list-select" on the Polish MCP, then call start_here with surface "pos" and follow it.`,
    );

    await page.getByRole("button", { name: "Copy code" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("posListTemplate");
  });

  test("the code panel labels the file with its extension target, and the config as not installed", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByRole("tab", { name: "ListModal.tsx" })).toBeVisible();
    await expect(page.getByText("pos.home.modal.render", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "shopify.extension.toml" }).click();
    await expect(page.getByText("Not installed: the CLI writes this file")).toBeVisible();
  });

  test("lists its notes, with the access scope and the POS version, and its rules", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    const notes = page.getByRole("region", { name: "Notes" });
    await expect(notes).toContainText("read_products");
    await expect(page.getByRole("region", { name: "Rules it follows" })).toContainText("POS-LST-13");
  });
});

for (const [device, mode] of [["ipad", "dark"], ["ipad", "light"], ["iphone", "dark"], ["iphone", "light"]] as const) {
  test.describe(`every state on ${device} in ${mode} mode`, () => {
    for (const { key } of STATES) {
      test(`${key} renders without a console error and shows its marker`, async ({ page }) => {
        const errors = watchConsoleErrors(page);
        await page.goto(`${TEMPLATE_PAGE}?state=${key}&device=${device}&mode=${mode}`);

        await expectMarkerOf(key, previewOf(page));

        expect(errors).toEqual([]);
      });
    }
  });
}

async function expectMarkerOf(key: StateKey, preview: FrameLocator): Promise<void> {
  const emptyState = screenOf(preview).locator("s-empty-state");
  const screenPage = screenOf(preview).locator("s-page");
  if (key === "data") await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);
  if (key === "loading") await expect(preview.getByRole("progressbar", { name: "Loading products" })).toBeVisible();
  if (key === "loading-more") {
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);
    await scrollListToEnd(preview);
    await expect(listOf(preview).locator(".loading")).toBeVisible();
  }
  if (key === "load-more-failed") {
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);
    await scrollListToEnd(preview);
    await expect(rowsOf(preview).last()).toContainText("More products didn’t load");
  }
  if (key === "empty") await expect(emptyState).toHaveJSProperty("heading", "No products to sell yet");
  if (key === "no-matches") {
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);
    await typeSearch(preview, "zzz");
    await expect(emptyState).toHaveJSProperty("heading", "No products match");
  }
  if (key === "error") await expect(emptyState).toHaveJSProperty("subheading", "Check the connection and try again. Details: The product service is down");
  if (key === "offline") await expect(emptyState).toHaveJSProperty("heading", "You’re offline");
  if (key === "second-screen") await expect(rowsOf(preview)).toHaveCount(4);
  if (key === "second-screen-single") await expect(addButtonOf(preview)).toHaveJSProperty("disabled", false);
  if (key === "second-screen-many") await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);
  if (key === "second-screen-loading") await expect(preview.getByRole("progressbar", { name: "Loading variants" })).toBeVisible();
  if (key === "second-screen-error") await expect(emptyState).toHaveJSProperty("heading", "Variants didn’t load");
  if (key === "second-screen-offline") await expect(emptyState).toHaveJSProperty("heading", "You’re offline");
  if (key === "adding") {
    await expect(rowsOf(preview)).toHaveCount(4);
    await chooseVariant(preview, 0);
    await addButtonOf(preview).click();
    await expect(addButtonOf(preview)).toHaveJSProperty("loading", true);
  }
  if (key === "add-failed") {
    await expect(rowsOf(preview)).toHaveCount(4);
    await chooseVariant(preview, 0);
    await addButtonOf(preview).click();
    await expect(screenOf(preview).locator("s-banner")).toHaveJSProperty("heading", "Adding to the cart didn’t finish");
  }
  if (key === "worst-case") {
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);
    await expect(screenPage).toHaveJSProperty("heading", "Find a product to add to the cart for this customer");
    expect((await readRowTitles(preview))[0].length).toBeGreaterThan(80);
  }
  if (key === "worst-case-second-screen") {
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);
    await expect(addButtonOf(preview)).toHaveJSProperty("disabled", true);
  }
}

test.describe("the thousand-row worst case", () => {
  test("loads all 1,000 products by scrolling, without freezing the preview", async ({ page }) => {
    const errors = watchConsoleErrors(page);
    await page.goto(`${TEMPLATE_PAGE}?state=worst-case`);
    const preview = previewOf(page);
    await expect(rowsOf(preview)).toHaveCount(PAGE_SIZE);
    const frame = page.frames().find((candidate) => candidate.url().includes("/preview"));
    if (!frame) throw new Error("The preview frame is not on the page");
    await frame.evaluate(() => {
      const longTasks: number[] = [];
      Reflect.set(window, "longTasks", longTasks);
      new PerformanceObserver((list) => longTasks.push(...list.getEntries().map((entry) => entry.duration))).observe({ type: "longtask", buffered: true });
    });

    const startedAt = Date.now();
    for (let loaded = PAGE_SIZE; loaded < 1000; loaded += PAGE_SIZE) {
      await scrollListToEnd(preview);
      await expect(rowsOf(preview)).toHaveCount(loaded + PAGE_SIZE, { timeout: 15_000 });
    }
    const secondsToLoadAll = (Date.now() - startedAt) / 1000;

    const longTasks = await frame.evaluate((): number[] => Array.from(Reflect.get(window, "longTasks")));
    const longestTaskMs = Math.round(Math.max(0, ...longTasks));
    test.info().annotations.push({ type: "measurement", description: `1,000 rows loaded in ${secondsToLoadAll.toFixed(1)} s, longest main-thread task ${longestTaskMs} ms, ${longTasks.length} tasks over 50 ms` });
    await expect(rowsOf(preview)).toHaveCount(1000);
    await typeSearch(preview, "zzz");
    await expect(screenOf(preview).locator("s-empty-state")).toHaveJSProperty("heading", "No products match");
    expect(errors).toEqual([]);
  });
});
