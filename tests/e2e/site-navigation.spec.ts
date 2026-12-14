import { expect, test, type Locator, type Page } from "@playwright/test";

const NAV_LABELS = ["Components", "Templates", "Set up your agent"] as const;

const PAGES = [
  { path: "/", current: undefined },
  { path: "/components", current: "Components" },
  { path: "/compare", current: "Components" },
  { path: "/gallery", current: "Templates" },
  { path: "/gallery/list-page", current: "Templates" },
  { path: "/setup", current: "Set up your agent" },
] as const;

function siteNav(page: Page): Locator {
  return page.getByRole("navigation", { name: "Site" });
}

function siteName(page: Page): Locator {
  return page.getByRole("banner").getByRole("link", { name: "Extend Shopify" });
}

test.describe("the shared header", () => {
  for (const { path, current } of PAGES) {
    test(`shows the site name and all three links on ${path}, with ${current ?? "the site name"} marked as current`, async ({
      page,
    }) => {
      await page.goto(path);

      await expect(siteName(page)).toBeVisible();
      for (const label of NAV_LABELS) {
        await expect(siteNav(page).getByRole("link", { name: label })).toBeVisible();
      }
      await expect(page.getByRole("banner").locator('[aria-current="page"]')).toHaveCount(1);
      if (current) {
        await expect(siteNav(page).getByRole("link", { name: current })).toHaveAttribute("aria-current", "page");
      } else {
        await expect(siteName(page)).toHaveAttribute("aria-current", "page");
      }
    });
  }

  test("takes you between every page", async ({ page }) => {
    await page.goto("/");

    await siteNav(page).getByRole("link", { name: "Components" }).click();
    await expect(page).toHaveURL(/\/components$/);
    await expect(page.getByRole("heading", { name: "Components", level: 1 })).toBeVisible();

    await siteNav(page).getByRole("link", { name: "Templates" }).click();
    await expect(page).toHaveURL(/\/gallery$/);
    await expect(page.getByRole("heading", { name: "Templates", level: 1 })).toBeVisible();

    await page.getByRole("link", { name: /List page/ }).click();
    await expect(page).toHaveURL(/\/gallery\/list-page(\?|$)/);
    await expect(siteNav(page).getByRole("link", { name: "Templates" })).toHaveAttribute("aria-current", "page");

    await siteNav(page).getByRole("link", { name: "Set up your agent" }).click();
    await expect(page).toHaveURL(/\/setup$/);
    await expect(page.getByRole("heading", { name: "Set up your agent", level: 1 })).toBeVisible();

    await siteName(page).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("stays off the template preview that the gallery shows in a frame", async ({ page }) => {
    await page.goto("/gallery/list-page/preview");

    await expect(page.getByText("Price lists", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("banner")).toHaveCount(0);
    await expect(siteNav(page)).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Extend Shopify" })).toHaveCount(0);
  });
});

test.describe("the home page", () => {
  test("says what the site is and leads to both halves", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByText(/Shopify admin UI components, plus templates, rules and an MCP server/)).toBeVisible();

    await page.getByRole("main").getByRole("link", { name: "Install components" }).click();
    await expect(page).toHaveURL(/\/components$/);

    await page.goto("/");
    await page.getByRole("main").getByRole("link", { name: "Browse templates" }).click();
    await expect(page).toHaveURL(/\/gallery$/);

    await page.goto("/");
    await page.getByRole("main").getByRole("link", { name: "Set up your agent" }).click();
    await expect(page).toHaveURL(/\/setup$/);
  });
});

test.describe("the components page", () => {
  test("keeps the installation section with commands for the origin you are on", async ({ page, baseURL }) => {
    await page.goto("/components");

    await expect(page.getByRole("heading", { name: "Installation" })).toBeVisible();
    await expect(page.getByText(`npx shadcn@latest add ${baseURL}/r/combobox.json`)).toBeVisible();
  });

  test("links to the comparison page, which still works", async ({ page }) => {
    await page.goto("/components");

    await page.getByRole("link", { name: "See the native-vs-ours comparison" }).click();

    await expect(page).toHaveURL(/\/compare$/);
    await expect(page.getByTestId("ours-pane")).toBeVisible();
    await expect(page.getByTestId("native-pane")).toBeVisible();
  });
});

test.describe("the setup page", () => {
  test("shows the Polish address for the origin you are on and copies it", async ({ page, context, baseURL }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/setup");
    const command = `claude mcp add --transport http polish ${baseURL}/mcp`;

    await expect(page.getByText(command)).toBeVisible();
    await page.locator("pre", { hasText: command }).locator("xpath=..").getByRole("button", { name: "Copy" }).click();

    await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(command);
  });

  test("shows the whole instruction line at a phone width, so people can read what they paste", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/setup");

    const line = page.locator("pre").filter({ hasText: "start_here" });

    await expect(line).toBeVisible();
    expect(await line.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  });

  test("names the three MCPs", async ({ page }) => {
    await page.goto("/setup");

    const list = page.getByRole("list").filter({ hasText: "Shopify Dev MCP" });

    await expect(list.getByRole("listitem")).toHaveCount(3);
  });
});

test.describe("at a phone width", () => {
  test.use({ viewport: { width: 375, height: 800 }, hasTouch: true });

  for (const { path } of PAGES) {
    test(`keeps the header inside the screen and usable on ${path}`, async ({ page }) => {
      await page.goto(path);

      for (const label of NAV_LABELS) {
        await expect(siteNav(page).getByRole("link", { name: label })).toBeInViewport({ ratio: 1 });
      }
      await expect(siteName(page)).toBeInViewport({ ratio: 1 });
    });
  }

  test("takes you to the setup page from the header", async ({ page }) => {
    await page.goto("/");

    await siteNav(page).getByRole("link", { name: "Set up your agent" }).tap();

    await expect(page).toHaveURL(/\/setup$/);
  });
});
