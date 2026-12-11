import { expect, test, type Page } from "@playwright/test";

import { PREVIEW_DEFINITIONS } from "@/app/gallery/_templates/preview-definitions";

const TEMPLATE_NAMES = Object.keys(PREVIEW_DEFINITIONS);

// Shopify's admin-next theme puts pages on a white background and draws sidebar sections
// flat, with no card of their own. A preview on any other colour shows them as bare strips.
const ADMIN_NEXT_PAGE_BACKGROUND = "rgb(255, 255, 255)";

async function readBackgroundBehindPage(page: Page): Promise<string> {
  await page.waitForFunction(() => customElements.get("s-page") !== undefined);
  return page.evaluate(() => {
    let element = document.querySelector("s-page")?.parentElement ?? null;
    while (element) {
      const background = getComputedStyle(element).backgroundColor;
      if (background !== "rgba(0, 0, 0, 0)") return background;
      element = element.parentElement;
    }
    return "none";
  });
}

test.describe("the preview page background", () => {
  for (const templateName of TEMPLATE_NAMES) {
    test(`${templateName} sits on the admin-next page colour`, async ({ page }) => {
      await page.goto(`/gallery/${templateName}/preview`);

      expect(await readBackgroundBehindPage(page)).toBe(ADMIN_NEXT_PAGE_BACKGROUND);
    });
  }

  test("the detail page sidebar sections blend into the page", async ({ page }) => {
    await page.goto("/gallery/detail-page/preview");
    const pageBackground = await readBackgroundBehindPage(page);

    const sidebarCardBackgrounds = await page.evaluate(() =>
      [...document.querySelectorAll("s-section[slot=aside]")].map((section) => {
        const card = section.shadowRoot?.querySelector(".card");
        return card ? getComputedStyle(card).backgroundColor : "missing";
      }),
    );

    expect(sidebarCardBackgrounds.length).toBeGreaterThan(0);
    for (const background of sidebarCardBackgrounds) expect(background).toBe(pageBackground);
  });
});
