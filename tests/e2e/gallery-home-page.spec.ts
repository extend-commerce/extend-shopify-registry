import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const STATES = ["working", "loading", "fresh", "dismissed", "metrics-failed", "partial", "worst-case"] as const;

function previewFrame(page: Page): FrameLocator {
  return page.frameLocator('iframe[title="Home page preview"]');
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

test.describe("the gallery index", () => {
  test("lists the home page template and opens it", async ({ page }) => {
    await page.goto("/gallery");

    await page.getByRole("link", { name: /Home page/ }).click();

    await expect(page).toHaveURL(/\/gallery\/home-page/);
    await expect(page.getByRole("heading", { name: "Home page", level: 1 })).toBeVisible();
  });
});

test.describe("a working home page", () => {
  test("shows the guide, one banner, the metrics, the callout and recent records", async ({ page }) => {
    await page.goto("/gallery/home-page");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { name: "Home", level: 1 })).toBeVisible();
    await expect(frame.getByText("2 of 4 steps completed")).toBeVisible();
    await expect(frame.getByRole("heading", { name: "Price lists", exact: true })).toBeVisible();
    await expect(frame.getByText("12", { exact: true })).toBeVisible();
    await expect(frame.getByText("48", { exact: true })).toBeVisible();
    await expect(frame.getByText("3 price lists have no customers")).toBeVisible();
    await expect(frame.getByText("Import your prices")).toBeVisible();
    await expect(frame.getByText("Standard wholesale")).toBeVisible();
    await expect(frame.locator("s-banner")).toHaveCount(1);
    await expect(page.getByTestId("preview-frame").locator("li", { hasText: "Home" }).first()).toHaveClass(
      /font-\(--es-font-weight-medium\)/,
    );
  });

  test("says the period once, and tones each trend by the direction that is good", async ({ page }) => {
    await page.goto("/gallery/home-page");
    const frame = previewFrame(page);

    await expect(frame.getByText("Last 7 days, compared with the 7 days before", { exact: true })).toHaveCount(1);
    await expect(frame.locator("s-badge", { hasText: "9%" })).toHaveAttribute("tone", "success");
    await expect(frame.locator("s-badge", { hasText: "4%" })).toHaveAttribute("tone", "critical");
    await expect(frame.locator("s-badge", { hasText: "25%" })).toHaveAttribute("tone", "success");
  });

  test("has two primary buttons, the page action and the guide step, and a secondary callout", async ({ page }) => {
    await page.goto("/gallery/home-page");
    const frame = previewFrame(page);

    await expect(frame.locator('s-button[variant="primary"]')).toHaveCount(2);
    await expect(frame.locator("s-button", { hasText: "Import prices" }).first()).toHaveAttribute("variant", "secondary");
    await expect(frame.getByRole("link", { name: "Import prices" })).toBeVisible();
  });

  test("dismissing the callout shows a toast and leaves the metrics", async ({ page }) => {
    await page.goto("/gallery/home-page");
    const frame = previewFrame(page);

    await frame.getByRole("button", { name: "Dismiss import prices" }).click();

    await expect(frame.getByText("Import your prices")).toHaveCount(0);
    await expect(frame.getByText("12", { exact: true })).toBeVisible();
    await expect(frame.getByRole("status").filter({ hasText: "Import prices dismissed" })).toBeVisible();
  });

  test("dismissing the guide keeps the recent records and offers a way back", async ({ page }) => {
    await page.goto("/gallery/home-page");
    const frame = previewFrame(page);

    await frame.getByRole("button", { name: "Dismiss guide" }).click();

    await expect(frame.getByText("2 of 4 steps completed")).toHaveCount(0);
    await expect(frame.getByText("Standard wholesale")).toBeVisible();
    await expect(frame.getByRole("button", { name: "Show setup guide" })).toBeVisible();
  });
});

test.describe("the states", () => {
  for (const state of STATES) {
    for (const width of ["desktop", "mobile"] as const) {
      test(`raises no page error in the ${state} state at ${width} width`, async ({ page }) => {
        const pageErrors: string[] = [];
        page.on("pageerror", (error) => pageErrors.push(error.message));

        await page.goto(`/gallery/home-page?state=${state}&width=${width}&extensions=on`);
        await expect(previewFrame(page).getByRole("heading", { name: "Home", level: 1 })).toBeVisible();
        await page.waitForTimeout(500);

        expect(pageErrors).toEqual([]);
      });
    }
  }

  for (const state of STATES) {
    test(`shows the page title on a full page load in the ${state} state`, async ({ page }) => {
      await page.goto(`/gallery/home-page/preview?state=${state}`);

      await expect(page.getByRole("heading", { name: "Home", level: 1 })).toBeVisible();
    });
  }

  test("loading names what is loading and keeps the page title", async ({ page }) => {
    await page.goto("/gallery/home-page?state=loading");
    const frame = previewFrame(page);

    await expect(frame.locator("s-text", { hasText: "Loading home" })).toBeVisible();
    await expect(frame.getByRole("heading", { name: "Home", level: 1 })).toBeVisible();
    await expect(frame.getByText("12", { exact: true })).toHaveCount(0);
  });

  test("a fresh install opens the guide, shows zeros and an empty recent list", async ({ page }) => {
    await page.goto("/gallery/home-page?state=fresh");
    const frame = previewFrame(page);

    await expect(frame.getByText("0 of 4 steps completed")).toBeVisible();
    await expect(frame.getByRole("heading", { name: "No price lists yet" })).toBeVisible();
    await expect(frame.locator('s-empty-state s-button')).toHaveCount(0);
    await expect(frame.locator('s-button[variant="primary"]')).toHaveCount(2);
    await expect(frame.getByText("Last 7 days, compared with the 7 days before")).toHaveCount(0);
    await expect(frame.getByText("Import your prices")).toHaveCount(0);
    await expect(frame.locator("s-banner")).toHaveCount(0);
  });

  test("everything dismissed still shows the metrics and the recent records", async ({ page }) => {
    await page.goto("/gallery/home-page?state=dismissed");
    const frame = previewFrame(page);

    await expect(page.getByText("The metrics and recent price lists stay")).toBeVisible();
    await expect(frame.getByText("2 of 4 steps completed")).toHaveCount(0);
    await expect(frame.getByText("Import your prices")).toHaveCount(0);
    await expect(frame.locator("s-banner")).toHaveCount(0);
    await expect(frame.getByText("12", { exact: true })).toBeVisible();
    await expect(frame.getByText("Standard wholesale")).toBeVisible();
    await expect(frame.getByRole("button", { name: "Show setup guide" })).toBeVisible();
  });

  test("a failed metrics request keeps the attention banner, and Retry in the metrics section loads the numbers", async ({ page }) => {
    await page.goto("/gallery/home-page?state=metrics-failed");
    const frame = previewFrame(page);

    await expect(page.getByText("Press Retry in the metrics section.")).toBeVisible();
    await expect(frame.getByText("Metrics couldn’t be loaded")).toBeVisible();
    await expect(frame.locator("s-banner")).toHaveCount(1);
    await expect(frame.getByText("3 price lists have no customers")).toBeVisible();
    await expect(frame.getByText("Standard wholesale")).toBeVisible();

    await frame.getByRole("button", { name: "Retry" }).click();

    await expect(frame.getByText("12", { exact: true })).toBeVisible();
    await expect(frame.getByText("Metrics couldn’t be loaded")).toHaveCount(0);
    await expect(frame.getByText("3 price lists have no customers")).toBeVisible();
  });

  test("one failed metric keeps the other, and Retry fills the one that failed", async ({ page }) => {
    await page.goto("/gallery/home-page?state=partial");
    const frame = previewFrame(page);

    await expect(frame.getByText("12", { exact: true })).toBeVisible();
    await expect(frame.getByText("Couldn’t load")).toBeVisible();
    await expect(frame.getByText("Lists without customers")).toBeVisible();
    await expect(frame.locator("s-banner")).toHaveCount(1);

    await frame.getByRole("button", { name: "Retry" }).click();

    await expect(frame.getByText("48", { exact: true })).toBeVisible();
    await expect(frame.getByText("Couldn’t load")).toHaveCount(0);
  });

  test("worst case keeps a large count and a long title inside the preview", async ({ page }) => {
    await page.goto("/gallery/home-page?state=worst-case");
    const frame = previewFrame(page);

    await expect(frame.getByText("1,248,903")).toBeVisible();
    await expect(frame.getByText(/Northern territories wholesale price list/)).toBeVisible();
    const frameBox = await page.locator('iframe[title="Home page preview"]').boundingBox();
    const title = await frame.getByText(/Northern territories wholesale price list/).boundingBox();
    expect((title?.x ?? 0) + (title?.width ?? 0)).toBeLessThanOrEqual((frameBox?.x ?? 0) + (frameBox?.width ?? 0) + 1);
  });
});

test.describe("the width switch", () => {
  test("stacks the metrics on mobile and keeps them side by side on desktop", async ({ page }) => {
    await page.goto("/gallery/home-page?width=mobile");
    const frame = previewFrame(page);
    const priceLists = await frame.getByRole("heading", { name: "Price lists", exact: true }).boundingBox();
    const customers = await frame.getByRole("heading", { name: "Customers on a list" }).boundingBox();

    expect((customers?.y ?? 0) - (priceLists?.y ?? 0)).toBeGreaterThan(40);

    await page.goto("/gallery/home-page?width=desktop");
    const wide = previewFrame(page);
    const widePriceLists = await wide.getByRole("heading", { name: "Price lists", exact: true }).boundingBox();
    const wideCustomers = await wide.getByRole("heading", { name: "Customers on a list" }).boundingBox();

    expect(wideCustomers?.x ?? 0).toBeGreaterThan((widePriceLists?.x ?? 0) + 40);
  });
});

test.describe("theme extension status", () => {
  test("stays hidden until the app turns the part on", async ({ page }) => {
    await page.goto("/gallery/home-page");

    await expect(previewFrame(page).getByText("Theme app extensions")).toHaveCount(0);
  });

  for (const width of ["desktop", "mobile"] as const) {
    test(`names what is on, off and unavailable, and only an off block can be added, at ${width} width`, async ({ page }) => {
      await page.goto(`/gallery/home-page?extensions=on&width=${width}`);
      const frame = previewFrame(page);

      await expect(frame.getByText("Theme app extensions")).toBeVisible();
      await expect(frame.getByText("Price list", { exact: true })).toBeVisible();
      await expect(frame.getByText("On", { exact: true })).toBeVisible();
      await expect(frame.getByText("Off", { exact: true })).toBeVisible();
      await expect(frame.getByText("Unavailable", { exact: true })).toBeVisible();
      await expect(frame.getByRole("link", { name: "Add to theme" })).toHaveCount(1);
    });
  }

  test("the worst case keeps a long block name readable beside its status", async ({ page }) => {
    await page.goto("/gallery/home-page?state=worst-case&extensions=on&width=mobile");
    const frame = previewFrame(page);

    await expect(frame.getByText("Seasonal wholesale price list for the northern territories")).toBeVisible();
    await expect(frame.getByText("Unavailable", { exact: true })).toBeVisible();
  });
});

test.describe("the copy buttons", () => {
  test("Copy code puts the template's code on the clipboard", async ({ page }) => {
    await page.goto("/gallery/home-page");

    await page.getByRole("button", { name: "Copy code" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("export function HomePage(");
    expect(copied).toContain("SetupGuide");
  });

  test("Copy prompt for your agent copies one line that names the template and get_template", async ({ page }) => {
    await page.goto("/gallery/home-page");

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).not.toContain("\n");
    expect(copied).toContain("home-page");
    expect(copied).toContain("get_template");
  });
});
