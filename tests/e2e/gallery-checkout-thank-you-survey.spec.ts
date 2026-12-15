import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const TEMPLATE_PAGE = "/gallery/checkout-thank-you-survey";
const WIDTHS = ["desktop", "mobile"] as const;
const SCREENSHOT_DIRECTORY = process.env.POLISH_E2E_SCREENSHOTS;
const STATES = [
  { key: "form", label: "Survey" },
  { key: "sending", label: "Sending" },
  { key: "server-error", label: "Server says no" },
  { key: "offline", label: "No connection" },
  { key: "send-late", label: "Answers after 10 seconds" },
  { key: "already-answered", label: "Already answered" },
  { key: "worst-case", label: "Worst case" },
] as const;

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

function pageUrl(query: { state?: string; width?: string } = {}): string {
  return `${TEMPLATE_PAGE}?${new URLSearchParams(query)}`;
}

async function expectNoSideScroll(page: Page): Promise<void> {
  const overflow = await page.frames()[1].evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function takeScreenshot(page: Page, state: string, width: string): Promise<void> {
  if (SCREENSHOT_DIRECTORY) await page.getByTestId("extension-frame").screenshot({ path: `${SCREENSHOT_DIRECTORY}/checkout-thank-you-survey-${state}-${width}.png` });
}

test.describe("the gallery index", () => {
  test("lists the thank-you survey under Checkout", async ({ page }) => {
    await page.goto("/gallery");

    await expect(page.getByRole("region", { name: "Checkout" }).getByRole("link", { name: /Thank-you page survey/ })).toBeVisible();
  });
});

test.describe("the thank-you survey page", () => {
  test("lists every state and keeps the choice in the address", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    for (const { label } of STATES) await expect(page.getByRole("button", { name: label, exact: true })).toBeVisible();

    await page.getByRole("button", { name: "No connection", exact: true }).click();

    expect(new URL(page.url()).searchParams.get("state")).toBe("offline");
  });

  test("shows the code with its extension target and the network access it needs", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByRole("tab", { name: "Survey.tsx" })).toBeVisible();
    await expect(page.getByText("purchase.thank-you.block.render", { exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Notes" })).toContainText("network access");
  });
});

for (const width of WIDTHS) {
  test.describe(`${width} width`, () => {
    test("sending without an answer puts the error on the question and sends nothing", async ({ page }) => {
      await page.goto(pageUrl({ width }));
      const preview = previewOf(page);

      await preview.getByRole("button", { name: "Send feedback" }).click();

      await expect(preview.getByText("Choose an answer, then send your feedback")).toBeVisible();
      await expect(preview.locator("s-banner")).toHaveCount(0);
    });

    test("choosing an answer and sending shows the thank-you banner and takes the form away", async ({ page }) => {
      const errors = watchConsoleErrors(page);
      await page.goto(pageUrl({ width }));
      const preview = previewOf(page);

      await preview.getByText("Neither easy nor hard", { exact: true }).click();
      await preview.locator("s-text-area textarea").fill("The address step took a while");
      await preview.getByRole("button", { name: "Send feedback" }).click();

      await expect(preview.getByText("Thanks for the feedback")).toBeVisible();
      await expect(preview.getByText("We’ve got your answer")).toBeVisible();
      await expect(preview.getByRole("button", { name: "Send feedback" })).toHaveCount(0);
      await takeScreenshot(page, "sent", width);
      expect(errors).toEqual([]);
    });

    test("when the server says no, the form stays and the line says the feedback was not saved", async ({ page }) => {
      await page.goto(pageUrl({ state: "server-error", width }));
      const preview = previewOf(page);

      await preview.getByText("Hard", { exact: true }).click();
      await preview.getByRole("button", { name: "Send feedback" }).click();

      await expect(preview.getByText("We couldn’t save your feedback. Try again in a moment.")).toBeVisible();
      await expect(preview.getByRole("button", { name: "Send feedback" })).toBeEnabled();
      await takeScreenshot(page, "server-error-pressed", width);
    });

    test("when the connection fails, the line says sending did not finish and that sending again is safe", async ({ page }) => {
      await page.goto(pageUrl({ state: "offline", width }));
      const preview = previewOf(page);

      await preview.getByText("Easy", { exact: true }).click();
      await preview.getByRole("button", { name: "Send feedback" }).click();

      await expect(preview.getByText(/Sending didn’t finish.*Sending it again is safe/)).toBeVisible();
      await takeScreenshot(page, "offline-pressed", width);
    });

    test("when the server answers after 10 seconds, the line says sending did not finish", async ({ page }) => {
      test.setTimeout(40_000);
      await page.goto(pageUrl({ state: "send-late", width }));
      const preview = previewOf(page);

      await preview.getByText("Easy", { exact: true }).click();
      await preview.getByRole("button", { name: "Send feedback" }).click();

      await expect(preview.getByText(/Sending didn’t finish/)).toBeVisible({ timeout: 15_000 });
      await takeScreenshot(page, "send-late-pressed", width);
    });

    for (const { key, label } of STATES) {
      test(`${label} renders without a console error or sideways scroll`, async ({ page }) => {
        const errors = watchConsoleErrors(page);
        await page.goto(pageUrl({ state: key, width }));
        const preview = previewOf(page);

        if (key === "already-answered") {
          await expect(preview.getByText("Thank you for your order").first()).toBeVisible();
          await expect(preview.locator("s-form")).toHaveCount(0);
        } else {
          await expect(preview.locator("s-form")).toBeVisible();
          await expect(preview.locator("s-choice")).toHaveCount(3);
          await expect(preview.getByRole("button", { name: /^Send/ })).toBeVisible();
        }
        if (key === "worst-case") await expect(preview.getByText(/Tell us how checking out went/)).toBeVisible();
        await expectNoSideScroll(page);
        await takeScreenshot(page, key, width);
        expect(errors).toEqual([]);
      });
    }
  });
}
