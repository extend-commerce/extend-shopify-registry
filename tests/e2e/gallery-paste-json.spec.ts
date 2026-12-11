import { expect, test, type FrameLocator, type Page, type Request } from "@playwright/test";

const MARKER = "ZX-MARKER-7f3a91";

const ORDERS = [
  {
    name: "#1001",
    createdAt: "2024-12-11T10:30:00Z",
    customer: { name: `Ada ${MARKER}` },
    total: { amount: "1234.50", currencyCode: "USD" },
    status: "PAID",
    items: [{ sku: "a" }, { sku: "b" }],
    quantity: 3,
    note: null,
  },
  {
    name: "#1002",
    createdAt: "2024-12-09",
    customer: { name: "Grace" },
    total: { amount: "80.00", currencyCode: "USD" },
    status: "PENDING",
    items: [],
    quantity: 1200,
    note: "",
  },
];

function previewFrame(page: Page): FrameLocator {
  return page.frameLocator('iframe[title="List page preview"]');
}

async function pasteJson(page: Page, value: unknown): Promise<void> {
  await page.getByRole("textbox", { name: "Sample rows (JSON)" }).fill(typeof value === "string" ? value : JSON.stringify(value));
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

test.describe("paste your JSON", () => {
  test("shows the columns of pasted rows, flattened and formatted by the same rules as fill_table", async ({ page }) => {
    await page.goto("/gallery/list-page");

    await pasteJson(page, ORDERS);

    const frame = previewFrame(page);
    for (const label of ["Name", "Created at", "Customer name", "Total", "Status", "Items", "Quantity", "Note"]) {
      await expect(frame.getByRole("columnheader", { name: label, exact: true })).toBeVisible();
    }
    await expect(frame.getByText("Dec 11, 2024")).toBeVisible();
    await expect(frame.getByText(`Ada ${MARKER}`)).toBeVisible();
    await expect(frame.getByText("$1,234.50 USD")).toBeVisible();
    await expect(frame.getByText("1,200")).toBeVisible();
    await expect(frame.locator("s-badge", { hasText: "Paid" })).toHaveAttribute("tone", "success");
    await expect(frame.locator("s-badge", { hasText: "Pending" })).toHaveAttribute("tone", "warning");
    await expect(frame.getByText("Not set").first()).toBeVisible();
    await expect(page.getByText(/2 rows\. Columns: Name \(text\)/)).toBeVisible();
  });

  test("aligns numbers, money and counts to the end with the table's own header formats", async ({ page }) => {
    await page.goto("/gallery/list-page");

    await pasteJson(page, ORDERS);

    const frame = previewFrame(page);
    await expect(frame.locator('s-table-header[format="currency"]')).toHaveText("Total");
    await expect(frame.locator('s-table-header[format="numeric"]')).toHaveText(["Items", "Quantity"]);
    await expect(frame.locator('s-table-header[listslot="primary"]')).toHaveText("Name");
    await expect(frame.locator('s-table-header[listslot="secondary"]')).toHaveText("Status");
  });

  test("shows the generated config next to the list page code, without the price list sample", async ({ page }) => {
    await page.goto("/gallery/list-page");

    await pasteJson(page, ORDERS);

    await expect(page.getByRole("tab", { name: "list-page-config.ts", exact: true })).toBeVisible();
    await expect(page.getByRole("tab", { name: "list-page.tsx", exact: true })).toBeVisible();
    await expect(page.getByRole("tab", { name: "price-list.ts", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Copy code" }).click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('{ key: "total", label: "Total", format: "money" },');
  });

  test("says what is wrong with broken JSON, in plain words, and keeps the sample table", async ({ page }) => {
    await page.goto("/gallery/list-page");

    await pasteJson(page, '[{"name": "A",}]');

    await expect(page.getByText(/^That is not valid JSON\./)).toBeVisible();
    await expect(previewFrame(page).getByRole("link", { name: "Standard wholesale" })).toBeVisible();
  });

  test("explains JSON that is not a list of objects", async ({ page }) => {
    await page.goto("/gallery/list-page");

    await pasteJson(page, '{"name": "A"}');
    await expect(page.getByText(/Wrap it in square brackets/)).toBeVisible();

    await pasteJson(page, `[${Array.from({ length: 1001 }, () => "{}").join(",")}]`);
    await expect(page.getByText("The list has 1,001 rows. The most Polish reads is 1,000.")).toBeVisible();
  });

  test("Reset to sample data clears the box and brings the sample back", async ({ page }) => {
    await page.goto("/gallery/list-page");
    await pasteJson(page, ORDERS);
    await expect(previewFrame(page).getByRole("columnheader", { name: "Customer name" })).toBeVisible();

    await page.getByRole("button", { name: "Reset to sample data" }).click();

    await expect(page.getByRole("textbox", { name: "Sample rows (JSON)" })).toHaveValue("");
    await expect(previewFrame(page).getByRole("link", { name: "Standard wholesale" })).toBeVisible();
  });

  test("keeps pasted data through the state switch, which reloads the preview", async ({ page }) => {
    await page.goto("/gallery/list-page");
    await pasteJson(page, ORDERS);

    await page.getByRole("button", { name: "Loading", exact: true }).click();
    await expect(previewFrame(page).locator('[role="status"] s-text', { hasText: "Loading items" })).toBeVisible();

    await page.getByRole("button", { name: "Empty", exact: true }).click();
    await expect(previewFrame(page).getByText("Create your first item")).toBeVisible();

    await page.getByRole("button", { name: "Data", exact: true }).click();
    await expect(previewFrame(page).getByText(`Ada ${MARKER}`)).toBeVisible();
  });

  test("builds the whole page from the columns: search, filters, sorts and the resource's words", async ({ page }) => {
    await page.goto("/gallery/list-page");
    await pasteJson(page, ORDERS);
    await page.getByRole("textbox", { name: "Resource name, one" }).fill("order");
    await page.getByRole("textbox", { name: "Resource name, many" }).fill("orders");

    const frame = previewFrame(page);
    await expect(frame.getByRole("heading", { level: 1, name: "Orders" })).toBeVisible();
    await expect(frame.locator('s-button[slot="primary-action"]')).toHaveText("Create order");
    await expect(frame.getByRole("button", { name: "Export orders" })).toBeVisible();
    await expect(frame.getByRole("searchbox", { name: "Search orders" })).toBeVisible();
    await expect(frame.getByRole("button", { name: "Status", exact: true })).toBeVisible();
    await expect(frame.getByRole("button", { name: "Currency", exact: true })).toBeVisible();
    await expect(page.getByTestId("preview-frame").locator("li", { hasText: /^Orders$/ })).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: 'The resource is "order" and "orders"' })).toBeVisible();
  });

  test("filters the pasted rows by a status the data has", async ({ page }) => {
    await page.goto("/gallery/list-page");
    await pasteJson(page, ORDERS);

    const frame = previewFrame(page);
    await expect(frame.getByText(`Ada ${MARKER}`)).toBeVisible();
    await expect(async () => {
      await frame.getByRole("button", { name: "Status", exact: true }).click();
      await expect(frame.getByRole("checkbox", { name: "Pending" })).toBeVisible({ timeout: 1000 });
    }).toPass();
    await frame.getByRole("checkbox", { name: "Pending" }).check();

    await expect(frame.getByText("Grace")).toBeVisible();
    await expect(frame.getByText(`Ada ${MARKER}`)).toHaveCount(0);
  });

  test("shows the No matches state for pasted data that has filters or search", async ({ page }) => {
    await page.goto("/gallery/list-page");
    await pasteJson(page, ORDERS);

    await page.getByRole("button", { name: "No matches", exact: true }).click();

    await expect(previewFrame(page).getByText("No items match that search").or(previewFrame(page).getByText(/match/)).first()).toBeVisible();
  });

  test("offers no No matches state for pasted data that has no search and no filters", async ({ page }) => {
    await page.goto("/gallery/list-page");
    await expect(page.getByRole("button", { name: "No matches", exact: true })).toBeVisible();

    await pasteJson(page, [{ a: 1, b: 2 }, { a: 3, b: 4 }]);

    await expect(page.getByRole("button", { name: "No matches", exact: true })).toHaveCount(0);
  });
});

test.describe("the worst-case switch on pasted data", () => {
  async function openWorstCase(page: Page): Promise<FrameLocator> {
    await page.goto("/gallery/list-page");
    await pasteJson(page, ORDERS);
    await previewFrame(page).getByText(`Ada ${MARKER}`).waitFor();
    await page.getByRole("button", { name: "Worst case", exact: true }).click();
    return previewFrame(page);
  }

  test("long values: text cells get far longer and stay on one line", async ({ page }) => {
    const frame = await openWorstCase(page);

    await page.getByRole("button", { name: "Long values", exact: true }).click();

    const longCell = frame.getByText(/with a name that keeps going/).first();
    await expect(longCell).toBeVisible();
    const height = await longCell.evaluate((element) => element.getBoundingClientRect().height);
    expect(height).toBeLessThan(40);
  });

  test("empty values: some cells read Not set", async ({ page }) => {
    const frame = await openWorstCase(page);

    await page.getByRole("button", { name: "Empty values", exact: true }).click();

    await expect(frame.getByText("Not set").first()).toBeVisible();
    await expect(frame.getByText("Not set")).not.toHaveCount(0);
  });

  test("one row: the table shows a single row", async ({ page }) => {
    const frame = await openWorstCase(page);

    await page.getByRole("button", { name: "One row", exact: true }).click();

    await expect(frame.locator("s-table-body s-table-row")).toHaveCount(1);
    await expect(frame.getByText("Grace")).toHaveCount(0);
  });

  test("1,000 rows: the table pages through them", async ({ page }) => {
    const frame = await openWorstCase(page);

    await page.getByRole("button", { name: "1,000 rows", exact: true }).click();

    await expect(frame.locator("s-table-body s-table-row")).toHaveCount(10);
    await expect(frame.locator("s-table")).toHaveJSProperty("hasNextPage", true);
    await frame.locator("s-table").evaluate((table) => table.dispatchEvent(new Event("nextpage")));
    await expect(frame.locator("s-table")).toHaveJSProperty("hasPreviousPage", true);
  });
});

test.describe("pasted data stays in the browser", () => {
  test("no request carries the pasted data, in its address or its body, and nothing is stored", async ({ page }) => {
    const requests: Request[] = [];
    page.on("request", (request) => requests.push(request));
    await page.goto("/gallery/list-page");

    await pasteJson(page, ORDERS);
    await expect(previewFrame(page).getByText(`Ada ${MARKER}`)).toBeVisible();
    await page.getByRole("button", { name: "Worst case", exact: true }).click();
    await page.getByRole("button", { name: "1,000 rows", exact: true }).click();
    await page.getByRole("button", { name: "Mobile", exact: true }).click();
    await page.getByRole("button", { name: "Desktop", exact: true }).click();

    const leaks = requests.filter(
      (request) => request.url().includes(MARKER) || (request.postData() ?? "").includes(MARKER),
    );
    expect(requests.length).toBeGreaterThan(0);
    expect(leaks.map((request) => request.url())).toEqual([]);
    expect(page.url()).not.toContain(MARKER);
    const iframeSource = await page.getByTestId("preview-iframe").getAttribute("src");
    expect(iframeSource).not.toContain(MARKER);
    const stored = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
    expect(stored).not.toContain(MARKER);
  });

  test("a fresh visit starts without the pasted data", async ({ page }) => {
    await page.goto("/gallery/list-page");
    await pasteJson(page, ORDERS);

    await page.reload();

    await expect(page.getByRole("textbox", { name: "Sample rows (JSON)" })).toHaveValue("");
  });
});
