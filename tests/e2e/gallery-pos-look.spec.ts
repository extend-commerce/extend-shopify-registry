import { expect, test, type Page, type Route } from "@playwright/test";

import { PINNED_COMMIT_SHORT } from "../../app/gallery/pos-look/calibration-model";

const CALIBRATION_PAGE = "/gallery/pos-look";
const SHOPIFY_IMAGES = "https://raw.githubusercontent.com/**";
const POS_TAG_COUNT = 40;
const TAGS_WITHOUT_SCREENSHOT = ["s-pos-list", "s-qr-code"];
// A 1 by 1 transparent PNG: the tests need an image that loads, never Shopify's own.
const TINY_PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

// The stand-ins are drawn once the page has mounted and defined the POS elements, so the checks wait for that.
async function waitForStandIns(page: Page): Promise<void> {
  await page.waitForFunction(() => customElements.get("s-box") !== undefined && customElements.get("s-text") !== undefined);
}

function watchConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

async function serveShopifyImages(page: Page): Promise<void> {
  await page.route(SHOPIFY_IMAGES, (route: Route) => route.fulfill({ status: 200, contentType: "image/png", body: TINY_PNG }));
}

test.describe("the POS calibration page", () => {
  test("lists the guessed tokens, and the count in the heading is the number listed", async ({ page }) => {
    await serveShopifyImages(page);
    await page.goto(CALIBRATION_PAGE);

    const section = page.locator("section[aria-labelledby=guessed-heading]");
    const heading = await section.getByRole("heading", { level: 2 }).innerText();
    const listed = await section.locator("[data-token]").count();

    expect(Number(/\((\d+)\)/.exec(heading)?.[1])).toBe(listed);
    expect(listed).toBeGreaterThan(0);
    await expect(section.locator("[data-token='device.ipad-width']")).toBeVisible();
    await expect(section.locator("[data-token='color.shadow']")).toContainText("dark:");
  });

  test("shows all 40 tags, with a stand-in for each and Shopify's image where Shopify has one", async ({ page }) => {
    await serveShopifyImages(page);
    const errors = watchConsoleErrors(page);
    await page.goto(CALIBRATION_PAGE);
    // The unit tests hold this list to the package's own. Here every tag in the index must have its section.
    const tags = await page.locator("[data-tag-link]").evaluateAll((links) => links.map((link) => link.getAttribute("data-tag-link") ?? ""));

    expect(tags).toHaveLength(POS_TAG_COUNT);
    expect(new Set(tags).size).toBe(POS_TAG_COUNT);
    for (const tag of tags) {
      await expect(page.locator(`[data-tag-link='${tag}']`), `${tag} has a link in the tag index`).toHaveCount(1);
      await expect(page.locator(`section[data-tags~='${tag}']`).first(), `${tag} has a section`).toBeAttached();
    }
    for (const tag of TAGS_WITHOUT_SCREENSHOT) {
      await expect(page.locator(`section[data-tags~='${tag}'] [data-testid=no-screenshot]`)).toContainText("Shopify has no screenshot");
    }
    expect(errors).toEqual([]);
  });

  test("loads each of Shopify's screenshots by URL from the pinned commit, and never from this site", async ({ page }) => {
    const requested: string[] = [];
    await page.route(SHOPIFY_IMAGES, (route) => {
      requested.push(route.request().url());
      return route.fulfill({ status: 200, contentType: "image/png", body: TINY_PNG });
    });
    await page.goto(CALIBRATION_PAGE);

    const sources = await page.locator("[data-testid=shopify-screenshot]").evaluateAll((images) => images.map((image) => image.getAttribute("src") ?? ""));

    expect(sources.length).toBeGreaterThan(30);
    for (const source of sources) {
      expect(source).toMatch(new RegExp(`^https://raw\\.githubusercontent\\.com/Shopify/ui-extensions/${PINNED_COMMIT_SHORT}[0-9a-f]+/.+\\.png$`));
    }
    expect(requested.length).toBeGreaterThan(0);
  });

  test("says so, in the place of the image, when Shopify's screenshot cannot load", async ({ page }) => {
    await page.route(SHOPIFY_IMAGES, (route) => route.abort());
    await page.goto(CALIBRATION_PAGE);

    const fallbacks = page.locator("[data-testid=screenshot-fallback]");
    await expect.poll(() => fallbacks.count()).toBeGreaterThan(30);
    await expect(fallbacks.first()).toContainText("Shopify's screenshot didn't load");
    await expect(fallbacks.first().getByRole("link", { name: "Open the image directly" })).toHaveAttribute("href", /raw\.githubusercontent\.com/);
    await expect(page.locator("[data-testid=shopify-screenshot]")).toHaveCount(0);
  });

  test("draws every stand-in with a defined POS element", async ({ page }) => {
    await serveShopifyImages(page);
    await page.goto(CALIBRATION_PAGE);
    await waitForStandIns(page);

    const tagsDrawn = await page.evaluate(() => {
      const used = new Set<string>();
      for (const element of document.querySelectorAll("[data-testid=stand-in] *")) {
        if (element.localName.startsWith("s-")) used.add(element.localName);
      }
      return [...used].map((name) => ({ name, isDefined: customElements.get(name) !== undefined }));
    });

    expect(tagsDrawn.length).toBeGreaterThanOrEqual(POS_TAG_COUNT - TAGS_WITHOUT_SCREENSHOT.length);
    expect(tagsDrawn.filter((tag) => !tag.isDefined)).toEqual([]);
  });

  test("is not linked from the home page, the gallery, the components page or the setup page", async ({ page }) => {
    for (const path of ["/", "/gallery", "/components", "/setup"]) {
      await page.goto(path);
      await expect(page.locator("a[href*='pos-look']"), `${path} links to the calibration page`).toHaveCount(0);
    }
  });

  test("is kept out of search engines", async ({ page }) => {
    await serveShopifyImages(page);
    await page.goto(CALIBRATION_PAGE);

    await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/);
  });

  test("fits a phone: nothing scrolls sideways", async ({ page }) => {
    await serveShopifyImages(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(CALIBRATION_PAGE);
    await waitForStandIns(page);

    const widths = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, window: window.innerWidth }));

    expect(widths.page).toBe(widths.window);
  });
});
