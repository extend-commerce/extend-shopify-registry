import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const STATES = ["data", "loading", "load-error", "no-customers", "save-error", "worst-case"] as const;

function previewFrame(page: Page): FrameLocator {
  return page.frameLocator('iframe[title="Detail page preview"]');
}

async function changePercentOff(frame: FrameLocator, value: string): Promise<void> {
  await frame.getByRole("spinbutton", { name: "Percent off standard prices" }).fill(value);
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

test.describe("the gallery index", () => {
  test("lists the detail page template and opens it", async ({ page }) => {
    await page.goto("/gallery");

    await page.getByRole("link", { name: /Detail page/ }).click();

    await expect(page).toHaveURL(/\/gallery\/detail-page/);
    await expect(page.getByRole("heading", { name: "Detail page", level: 1 })).toBeVisible();
  });
});

test.describe("the detail page preview", () => {
  test("shows the page header, both columns and the frame's own nav", async ({ page }) => {
    await page.goto("/gallery/detail-page");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { name: "Standard wholesale", level: 1 })).toBeVisible();
    await expect(frame.getByRole("link", { name: "Price lists", exact: true }).first()).toBeVisible();
    await expect(frame.getByRole("button", { name: "Duplicate" })).toBeVisible();
    await expect(frame.getByRole("button", { name: "Delete", exact: true })).toBeVisible();
    await expect(frame.getByText("Price list details")).toBeVisible();
    await expect(frame.getByText("Summary")).toBeVisible();
    await expect(frame.getByText("24 customers")).toBeVisible();
    await expect(page.getByTestId("preview-frame").getByText("Example app")).toBeVisible();
  });

  for (const state of STATES) {
    test(`shows the page header on a full page load in the ${state} state`, async ({ page }) => {
      await page.goto(`/gallery/detail-page/preview?state=${state}`);

      await expect(page.getByRole("link", { name: "Price lists", exact: true }).first()).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });
  }

  test("has no Save button of its own, and no save bar until a value changes", async ({ page }) => {
    await page.goto("/gallery/detail-page");
    const frame = previewFrame(page);

    await expect(frame.getByRole("button", { name: "Save", exact: true })).toHaveCount(0);
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
  });
});

test.describe("the states", () => {
  test("loading shows a named spinner and keeps the heading and breadcrumb", async ({ page }) => {
    await page.goto("/gallery/detail-page?state=loading");
    const frame = previewFrame(page);

    await expect(frame.locator("s-text", { hasText: "Loading price list" })).toBeVisible();
    await expect(frame.getByRole("heading", { name: "Price list", level: 1 })).toBeVisible();
    await expect(frame.getByRole("link", { name: "Price lists", exact: true }).first()).toBeVisible();
  });

  test("load error shows a critical banner, and Retry loads the price list", async ({ page }) => {
    await page.goto("/gallery/detail-page?state=load-error");
    const frame = previewFrame(page);

    await expect(frame.getByText("Price list couldn’t be loaded")).toBeVisible();
    await expect(page.getByText("Press Retry.")).toBeVisible();

    await frame.getByRole("button", { name: "Retry" }).click();

    await expect(frame.getByRole("heading", { name: "Standard wholesale", level: 1 })).toBeVisible();
  });

  test("no customers shows an empty state with one Add customers action", async ({ page }) => {
    await page.goto("/gallery/detail-page?state=no-customers");
    const frame = previewFrame(page);

    await expect(frame.getByText("No customers on this price list")).toBeVisible();
    await expect(frame.getByRole("button", { name: "Add customers" })).toHaveCount(1);

    await frame.getByRole("button", { name: "Add customers" }).click();

    await expect(frame.getByText("New customer 1", { exact: true })).toBeVisible();
  });

  test("worst case keeps a long name, empty values and 1,000 customers readable", async ({ page }) => {
    await page.goto("/gallery/detail-page?state=worst-case");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { level: 1 })).toContainText("International distributor contract pricing");
    await expect(frame.getByText("1,000", { exact: true })).toBeVisible();
    await expect(frame.getByText("Not set").first()).toBeVisible();
    await expect(frame.getByRole("row")).toHaveCount(11);
  });

  test("writes the state into the page address and opens on the state in it", async ({ page }) => {
    await page.goto("/gallery/detail-page");

    await page.getByRole("button", { name: "Loading", exact: true }).click();
    await expect(page).toHaveURL(/state=loading/);

    await page.goto("/gallery/detail-page?state=no-customers");
    await expect(page.getByRole("button", { name: "No customers", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("the save bar", () => {
  test("shows when a value changes, and Discard puts the value back and hides it", async ({ page }) => {
    await page.goto("/gallery/detail-page");
    const frame = previewFrame(page);

    await changePercentOff(frame, "20");

    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();
    await expect(frame.getByText("Preview stand-in")).toBeVisible();

    await frame.getByRole("button", { name: "Discard" }).click();

    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
    await expect(frame.getByRole("spinbutton", { name: "Percent off standard prices" })).toHaveValue("15");
  });

  test("hides again when the value is changed back by hand", async ({ page }) => {
    await page.goto("/gallery/detail-page");
    const frame = previewFrame(page);

    await changePercentOff(frame, "20");
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();
    await changePercentOff(frame, "15");

    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
  });

  test("Save keeps the values, hides the bar, shows a toast and updates the summary", async ({ page }) => {
    await page.goto("/gallery/detail-page");
    const frame = previewFrame(page);

    await changePercentOff(frame, "20");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(frame.getByRole("status").filter({ hasText: "Price list saved" })).toBeVisible();
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
    await expect(frame.getByText("20% off standard prices")).toBeVisible();
    await expect(frame.getByRole("spinbutton", { name: "Percent off standard prices" })).toHaveValue("20");
  });

  test("a failed save keeps the bar and the values and shows a banner with Retry", async ({ page }) => {
    await page.goto("/gallery/detail-page?state=save-error");
    const frame = previewFrame(page);
    await expect(page.getByText("Change a field and press Save")).toBeVisible();

    await changePercentOff(frame, "20");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(frame.getByText("Price list couldn’t be saved")).toBeVisible();
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();
    await expect(frame.getByRole("spinbutton", { name: "Percent off standard prices" })).toHaveValue("20");
    await expect(frame.getByRole("button", { name: "Retry" })).toBeVisible();
  });
});

test.describe("errors under the field", () => {
  test("show only after the merchant leaves the field, and clear once the value is valid", async ({ page }) => {
    await page.goto("/gallery/detail-page");
    const frame = previewFrame(page);
    const name = frame.getByRole("textbox", { name: "Name" });

    await name.fill("");
    await expect(frame.getByText("Enter a price list name")).toHaveCount(0);

    await name.blur();
    await expect(frame.getByText("Enter a price list name")).toBeVisible();

    await name.fill("Europe wholesale");
    await expect(frame.getByText("Enter a price list name")).toHaveCount(0);
  });

  test("saving with an invalid value shows every error and does not save", async ({ page }) => {
    await page.goto("/gallery/detail-page");
    const frame = previewFrame(page);

    await changePercentOff(frame, "150");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(frame.getByText("Enter a percent from 0 to 100")).toBeVisible();
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();
    await expect(frame.getByRole("status").filter({ hasText: "Price list saved" })).toHaveCount(0);
  });
});

test.describe("a save that fails validation", () => {
  test("moves focus to the first invalid field in the page, and its error is the field's accessible description", async ({ page }) => {
    await page.goto("/gallery/detail-page");
    const frame = previewFrame(page);
    const name = frame.getByRole("textbox", { name: "Name" });

    await name.fill("");
    await changePercentOff(frame, "150");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription(/Enter a price list name/);
  });

  test("focuses a field lower down when it is the only invalid one", async ({ page }) => {
    await page.goto("/gallery/detail-page");
    const frame = previewFrame(page);
    const percentOff = frame.getByRole("spinbutton", { name: "Percent off standard prices" });

    await changePercentOff(frame, "150");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(percentOff).toBeFocused();
    await expect(percentOff).toHaveAccessibleDescription(/Enter a percent from 0 to 100/);
  });
});

test.describe("the customers section", () => {
  test("removing a customer updates the row and the count", async ({ page }) => {
    await page.goto("/gallery/detail-page");
    const frame = previewFrame(page);

    await frame.getByRole("button", { name: "Remove Amelia Stone from this price list" }).click();

    await expect(frame.getByRole("link", { name: "Amelia Stone" })).toHaveCount(0);
    await expect(frame.getByText("23 customers")).toBeVisible();
  });

  test("search narrows the rows, and a search with no result offers Clear search", async ({ page }) => {
    await page.goto("/gallery/detail-page");
    const frame = previewFrame(page);

    await frame.getByRole("searchbox", { name: "Search customers" }).fill("noah");
    await expect(frame.getByRole("link", { name: "Noah Ward" })).toBeVisible();
    await expect(frame.getByRole("link", { name: "Amelia Stone" })).toHaveCount(0);

    await frame.getByRole("searchbox", { name: "Search customers" }).fill("zzz");
    await expect(frame.getByText("No customers match that search")).toBeVisible();

    await frame.getByRole("button", { name: "Clear search" }).click();
    await expect(frame.getByRole("link", { name: "Amelia Stone" })).toBeVisible();
  });

  test("shows ten customers a page and moves to the next page", async ({ page }) => {
    await page.goto("/gallery/detail-page");
    const frame = previewFrame(page);
    await expect(frame.getByRole("link", { name: "Ibrahim Haddad" })).toBeVisible();
    await expect(frame.getByRole("link", { name: "Grace Nguyen" })).toHaveCount(0);

    await frame.getByRole("button", { name: "Go to next page" }).click();

    await expect(frame.getByRole("link", { name: "Grace Nguyen" })).toBeVisible();
    await expect(frame.getByRole("link", { name: "Amelia Stone" })).toHaveCount(0);
  });
});

test.describe("deleting", () => {
  test("Delete asks for confirmation in a modal, and Cancel closes it", async ({ page }) => {
    await page.goto("/gallery/detail-page");
    const frame = previewFrame(page);

    await frame.getByRole("button", { name: "Delete", exact: true }).click();

    await expect(frame.getByRole("heading", { name: "Delete price list" })).toBeVisible();
    await expect(frame.getByText("This can’t be undone")).toBeVisible();

    await frame.getByRole("button", { name: "Cancel" }).click();
    await expect(frame.getByRole("heading", { name: "Delete price list" })).toBeHidden();
  });
});

test.describe("the width switch", () => {
  test("stacks the sidebar under the main column and keeps its content reachable on mobile", async ({ page }) => {
    await page.goto("/gallery/detail-page?width=mobile");
    const frame = previewFrame(page);

    await expect(frame.getByText("Summary")).toBeVisible();
    await expect(frame.getByText("Popular with distributors")).toBeVisible();
    // Polaris headings and sections have no box of their own, so compare a field with a sidebar button
    const details = await frame.getByRole("textbox", { name: "Name" }).boundingBox();
    const summary = await frame.getByRole("button", { name: "Edit notes" }).boundingBox();
    expect(summary?.y ?? 0).toBeGreaterThan(details?.y ?? 0);
    const frameBox = await page.locator('iframe[title="Detail page preview"]').boundingBox();
    expect((summary?.x ?? 0) + (summary?.width ?? 0)).toBeLessThanOrEqual((frameBox?.x ?? 0) + (frameBox?.width ?? 0));
  });

  test("highlights Price lists in the frame nav on desktop", async ({ page }) => {
    await page.goto("/gallery/detail-page");

    await expect(page.getByTestId("preview-frame").locator("li", { hasText: "Price lists" })).toHaveClass(/font-\(--es-font-weight-medium\)/);
  });
});

test.describe("the copy buttons", () => {
  test("Copy code puts the template's code on the clipboard", async ({ page }) => {
    await page.goto("/gallery/detail-page");

    await page.getByRole("button", { name: "Copy code" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("export function DetailPage(");
    expect(copied).toContain('from "@/hooks/use-save-bar-form"');
  });

  test("Copy prompt for your agent copies one line that names the template and get_template", async ({ page }) => {
    await page.goto("/gallery/detail-page");

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).not.toContain("\n");
    expect(copied).toContain("detail-page");
    expect(copied).toContain("get_template");
  });
});
