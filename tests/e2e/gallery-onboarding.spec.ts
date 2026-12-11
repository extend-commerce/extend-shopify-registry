import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const STATES = ["fresh", "in-progress", "all-done", "dismissed", "loading", "worst-case"] as const;

function previewFrame(page: Page): FrameLocator {
  return page.frameLocator('iframe[title="Onboarding preview"]');
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

test.describe("the gallery index", () => {
  test("lists the onboarding template and opens it", async ({ page }) => {
    await page.goto("/gallery");

    await page.getByRole("link", { name: /Onboarding/ }).click();

    await expect(page).toHaveURL(/\/gallery\/onboarding/);
    await expect(page.getByRole("heading", { name: "Onboarding", level: 1 })).toBeVisible();
  });
});

test.describe("a fresh guide", () => {
  test("shows the guide, the progress, every step and Home as the current page in the frame's nav", async ({ page }) => {
    await page.goto("/gallery/onboarding");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { name: "Home", level: 1 })).toBeVisible();
    await expect(frame.getByText("Setup guide", { exact: true }).first()).toBeVisible();
    await expect(frame.getByText("0 of 4 steps completed")).toBeVisible();
    await expect(frame.getByRole("progressbar", { name: "Setup progress" })).toBeVisible();
    for (const step of ["Add a price list", "Choose your currency", "Add customers", "Turn on ledger sync"]) {
      await expect(frame.getByRole("checkbox", { name: step })).toBeVisible();
    }
    await expect(page.getByTestId("preview-frame").locator("li", { hasText: "Home" })).toHaveClass(
      /font-\(--es-font-weight-medium\)/,
    );
  });

  test("opens only the first step, and every step's action goes to a page", async ({ page }) => {
    await page.goto("/gallery/onboarding");
    const frame = previewFrame(page);

    await expect(frame.getByText("Start with one list. You can change its prices at any time")).toBeVisible();
    await expect(frame.getByText("We use your currency to show prices the same way everywhere")).toBeHidden();
    await expect(frame.getByRole("link", { name: "Create price list" })).toHaveAttribute("href", "#");
  });

  test("opens another step when the merchant asks, and hides it again", async ({ page }) => {
    await page.goto("/gallery/onboarding");
    const frame = previewFrame(page);

    await frame.getByRole("button", { name: "Show details for Choose your currency" }).click();

    await expect(frame.getByText("We use your currency to show prices the same way everywhere")).toBeVisible();

    await frame.getByRole("button", { name: "Hide details for Choose your currency" }).click();

    await expect(frame.getByText("We use your currency to show prices the same way everywhere")).toBeHidden();
  });
});

test.describe("steps completing", () => {
  test("ticking a step moves the progress and opens the next step", async ({ page }) => {
    await page.goto("/gallery/onboarding");
    const frame = previewFrame(page);

    await frame.getByRole("checkbox", { name: "Add a price list" }).check();

    await expect(frame.getByText("1 of 4 steps completed")).toBeVisible();
    await expect(frame.getByRole("checkbox", { name: "Add a price list" })).toBeChecked();
    await expect(frame.getByText("We use your currency to show prices the same way everywhere")).toBeVisible();
    await expect(frame.getByText("Start with one list. You can change its prices at any time")).toBeHidden();
  });

  test("in progress starts with two steps done and the third open", async ({ page }) => {
    await page.goto("/gallery/onboarding?state=in-progress");
    const frame = previewFrame(page);

    await expect(frame.getByText("2 of 4 steps completed")).toBeVisible();
    await expect(frame.getByRole("checkbox", { name: "Add a price list" })).toBeChecked();
    await expect(frame.getByRole("checkbox", { name: "Add customers" })).not.toBeChecked();
    await expect(frame.getByText("Choose who gets the prices on a list")).toBeVisible();
  });

  test("the last step done shows one quiet confirmation in place of the steps", async ({ page }) => {
    await page.goto("/gallery/onboarding?state=in-progress");
    const frame = previewFrame(page);

    await frame.getByRole("checkbox", { name: "Add customers" }).check();
    // The guide replaces itself when this step completes, so no checked box is left for check() to verify.
    await frame.getByRole("checkbox", { name: "Turn on ledger sync" }).click();

    await expect(frame.getByRole("status").filter({ hasText: "Setup is complete" })).toBeVisible();
    await expect(frame.getByText("4 of 4 steps completed")).toBeVisible();
    await expect(frame.getByRole("checkbox")).toHaveCount(0);
    await expect(frame.getByRole("button", { name: "Dismiss guide" })).toHaveCount(0);
  });
});

test.describe("dismissing and finishing later", () => {
  test("Dismiss hides the guide, keeps the rest of the page and offers to bring it back", async ({ page }) => {
    await page.goto("/gallery/onboarding?state=in-progress");
    const frame = previewFrame(page);

    await frame.getByRole("button", { name: "Dismiss guide" }).click();

    await expect(frame.getByText("2 of 4 steps completed")).toHaveCount(0);
    await expect(frame.getByText("Recent activity")).toBeVisible();

    await frame.getByRole("button", { name: "Show setup guide" }).click();

    await expect(frame.getByText("2 of 4 steps completed")).toBeVisible();
    await expect(frame.getByRole("button", { name: "Show setup guide" })).toHaveCount(0);
  });

  test("the dismissed state opens with the guide hidden and the way back showing", async ({ page }) => {
    await page.goto("/gallery/onboarding?state=dismissed");
    const frame = previewFrame(page);

    await expect(page.getByText("Press Show setup guide to bring the guide back")).toBeVisible();
    await expect(frame.getByText("1 of 4 steps completed")).toHaveCount(0);
    await expect(frame.getByText("Recent activity")).toBeVisible();
    await expect(frame.getByRole("button", { name: "Show setup guide" })).toBeVisible();
  });
});

test.describe("removing the guide once setup is done", () => {
  test("Remove guide takes it away for good and leaves the rest of the page", async ({ page }) => {
    await page.goto("/gallery/onboarding?state=all-done");
    const frame = previewFrame(page);
    await expect(page.getByText("Press Remove guide to remove it")).toBeVisible();

    await frame.getByRole("button", { name: "Remove guide" }).click();

    await expect(frame.getByText("Setup is complete")).toHaveCount(0);
    await expect(frame.getByText("Recent activity")).toBeVisible();
    await expect(frame.getByRole("button", { name: "Show setup guide" })).toHaveCount(0);
  });
});

test.describe("the states", () => {
  for (const state of STATES) {
    test(`shows the page title on a full page load in the ${state} state`, async ({ page }) => {
      await page.goto(`/gallery/onboarding/preview?state=${state}`);

      await expect(page.getByRole("heading", { name: "Home", level: 1 })).toBeVisible();
    });
  }

  test("loading shows a named spinner and keeps the page title", async ({ page }) => {
    await page.goto("/gallery/onboarding?state=loading");
    const frame = previewFrame(page);

    await expect(frame.locator("s-text", { hasText: "Loading setup guide" })).toBeVisible();
    await expect(frame.getByRole("heading", { name: "Home", level: 1 })).toBeVisible();
  });

  test("worst case keeps five steps with long words inside the preview", async ({ page }) => {
    await page.goto("/gallery/onboarding?state=worst-case");
    const frame = previewFrame(page);

    await expect(frame.getByRole("checkbox")).toHaveCount(5);
    await expect(frame.getByText(/Add your first wholesale price list for distributors/)).toBeVisible();
    const frameBox = await page.locator('iframe[title="Onboarding preview"]').boundingBox();
    const action = await frame.getByRole("link", { name: /Create wholesale price list for distributors/ }).boundingBox();
    expect((action?.x ?? 0) + (action?.width ?? 0)).toBeLessThanOrEqual((frameBox?.x ?? 0) + (frameBox?.width ?? 0));
  });

  test("writes the state into the page address and opens on the state in it", async ({ page }) => {
    await page.goto("/gallery/onboarding");

    await page.getByRole("button", { name: "In progress", exact: true }).click();
    await expect(page).toHaveURL(/state=in-progress/);

    await page.goto("/gallery/onboarding?state=dismissed");
    await expect(page.getByRole("button", { name: "Dismissed", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("the width switch", () => {
  test("keeps the guide inside the preview on mobile, with every step reachable", async ({ page }) => {
    await page.goto("/gallery/onboarding?width=mobile");
    const frame = previewFrame(page);

    await expect(frame.getByRole("checkbox", { name: "Turn on ledger sync" })).toBeVisible();
    const frameBox = await page.locator('iframe[title="Onboarding preview"]').boundingBox();
    const action = await frame.getByRole("link", { name: "Create price list" }).boundingBox();
    expect((action?.x ?? 0) + (action?.width ?? 0)).toBeLessThanOrEqual((frameBox?.x ?? 0) + (frameBox?.width ?? 0));
    await frame.getByRole("button", { name: "Show details for Turn on ledger sync" }).click();
    await expect(frame.getByRole("link", { name: "Set up ledger sync" })).toBeVisible();
  });
});

test.describe("the copy buttons", () => {
  test("Copy code puts the template's code on the clipboard", async ({ page }) => {
    await page.goto("/gallery/onboarding");

    await page.getByRole("button", { name: "Copy code" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("export function OnboardingPage(");
    expect(copied).toContain("assertStepLimit");
  });

  test("Copy prompt for your agent copies one line that names the template and get_template", async ({ page }) => {
    await page.goto("/gallery/onboarding");

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).not.toContain("\n");
    expect(copied).toContain("onboarding");
    expect(copied).toContain("get_template");
  });
});
