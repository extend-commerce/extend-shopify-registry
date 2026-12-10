import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const STATES = ["data", "loading", "load-error", "save-error", "worst-case"] as const;

function previewFrame(page: Page): FrameLocator {
  return page.frameLocator('iframe[title="Settings page preview"]');
}

// The save bar sits at the top of the preview frame. Playwright scrolls the outer page to reach a
// field lower down, which takes the bar out of view, so scroll back to it before using it.
async function discardChanges(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await previewFrame(page).getByRole("button", { name: "Discard" }).click();
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

test.describe("the gallery index", () => {
  test("lists the settings page template and opens it", async ({ page }) => {
    await page.goto("/gallery");

    await page.getByRole("link", { name: /Settings page/ }).click();

    await expect(page).toHaveURL(/\/gallery\/settings-page/);
    await expect(page.getByRole("heading", { name: "Settings page", level: 1 })).toBeVisible();
  });
});

test.describe("the settings page preview", () => {
  test("shows the title, every section and the frame's own nav with Settings current", async ({ page }) => {
    await page.goto("/gallery/settings-page");
    const frame = previewFrame(page);

    await expect(frame.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
    for (const section of ["Business details", "Notifications", "Connected accounts", "Preferences", "Tools"]) {
      await expect(frame.getByText(section, { exact: true }).first()).toBeVisible();
    }
    await expect(frame.getByRole("textbox", { name: "Business name" })).toHaveValue("Northwind Supply");
    await expect(page.getByTestId("preview-frame").locator("li", { hasText: "Settings" })).toHaveClass(
      /font-\(--es-font-weight-medium\)/,
    );
  });

  for (const state of STATES) {
    test(`shows the page title on a full page load in the ${state} state`, async ({ page }) => {
      await page.goto(`/gallery/settings-page/preview?state=${state}`);

      await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
    });
  }

  test("has no Save button of its own, and no save bar until a value changes", async ({ page }) => {
    await page.goto("/gallery/settings-page");
    const frame = previewFrame(page);

    await expect(frame.getByRole("button", { name: "Save", exact: true })).toHaveCount(0);
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
  });
});

test.describe("the states", () => {
  test("loading shows a named spinner and keeps the page title", async ({ page }) => {
    await page.goto("/gallery/settings-page?state=loading");
    const frame = previewFrame(page);

    await expect(frame.locator("s-text", { hasText: "Loading settings" })).toBeVisible();
    await expect(frame.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
  });

  test("load error shows a critical banner, and Retry loads the settings", async ({ page }) => {
    await page.goto("/gallery/settings-page?state=load-error");
    const frame = previewFrame(page);

    await expect(frame.getByText("Settings couldn’t be loaded")).toBeVisible();
    await expect(page.getByText("Press Retry.")).toBeVisible();

    await frame.getByRole("button", { name: "Retry" }).click();

    await expect(frame.getByRole("textbox", { name: "Business name" })).toHaveValue("Northwind Supply");
  });

  test("worst case keeps long values readable and the empty phone field empty", async ({ page }) => {
    await page.goto("/gallery/settings-page?state=worst-case");
    const frame = previewFrame(page);

    await expect(frame.getByRole("textbox", { name: "Business name" })).toHaveValue(/Wholesale Distribution Division/);
    await expect(frame.getByRole("textbox", { name: "Phone" })).toHaveValue("");
    await expect(frame.getByRole("checkbox", { checked: true })).toHaveCount(3);
  });

  test("writes the state into the page address and opens on the state in it", async ({ page }) => {
    await page.goto("/gallery/settings-page");

    await page.getByRole("button", { name: "Loading", exact: true }).click();
    await expect(page).toHaveURL(/state=loading/);

    await page.goto("/gallery/settings-page?state=worst-case");
    await expect(page.getByRole("button", { name: "Worst case", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("the save bar", () => {
  test("shows when a value changes, and Discard puts the value back and hides it", async ({ page }) => {
    await page.goto("/gallery/settings-page");
    const frame = previewFrame(page);

    await frame.getByRole("textbox", { name: "Phone" }).fill("+1 555 0199");

    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();
    await expect(frame.getByText("Preview stand-in")).toBeVisible();

    await frame.getByRole("button", { name: "Discard" }).click();

    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
    await expect(frame.getByRole("textbox", { name: "Phone" })).toHaveValue("+1 555 0100");
  });

  test("a choice, a select and a checkbox each raise the save bar", async ({ page }) => {
    await page.goto("/gallery/settings-page");
    const frame = previewFrame(page);
    const bar = frame.getByRole("region", { name: "Save bar" });

    await frame.getByRole("radio", { name: "Euro (EUR)" }).check();
    await expect(bar).toBeVisible();
    await discardChanges(page);
    await expect(bar).toBeHidden();

    await frame.getByRole("checkbox", { name: "Customer requests" }).check();
    await expect(bar).toBeVisible();
    await discardChanges(page);
    await expect(bar).toBeHidden();

    await frame.getByRole("combobox", { name: "Notification frequency" }).selectOption({ label: "Daily digest" });
    await expect(bar).toBeVisible();
  });

  test("Save keeps the values, hides the bar and shows a toast", async ({ page }) => {
    await page.goto("/gallery/settings-page");
    const frame = previewFrame(page);

    await frame.getByRole("textbox", { name: "Phone" }).fill("+1 555 0199");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(frame.getByRole("status").filter({ hasText: "Settings saved" })).toBeVisible();
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
    await expect(frame.getByRole("textbox", { name: "Phone" })).toHaveValue("+1 555 0199");
  });

  test("a failed save keeps the bar and the values and shows a banner with Retry", async ({ page }) => {
    await page.goto("/gallery/settings-page?state=save-error");
    const frame = previewFrame(page);
    await expect(page.getByText("Change a field and press Save")).toBeVisible();

    await frame.getByRole("textbox", { name: "Phone" }).fill("+1 555 0199");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(frame.getByText("Settings couldn’t be saved")).toBeVisible();
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();
    await expect(frame.getByRole("textbox", { name: "Phone" })).toHaveValue("+1 555 0199");
    await expect(frame.getByRole("button", { name: "Retry" })).toBeVisible();
  });
});

test.describe("errors under the field", () => {
  test("show only after the merchant leaves the field, and clear once the value is valid", async ({ page }) => {
    await page.goto("/gallery/settings-page");
    const frame = previewFrame(page);
    const businessName = frame.getByRole("textbox", { name: "Business name" });

    await businessName.fill("");
    await expect(frame.getByText("Enter a business name")).toHaveCount(0);

    await businessName.blur();
    await expect(frame.getByText("Enter a business name")).toBeVisible();

    await businessName.fill("Northwind Supply");
    await expect(frame.getByText("Enter a business name")).toHaveCount(0);
  });

  test("shows a different message for an email that is wrong than for one that is missing", async ({ page }) => {
    await page.goto("/gallery/settings-page");
    const frame = previewFrame(page);
    const email = frame.getByRole("textbox", { name: "Contact email" });

    await email.fill("not-an-email");
    await email.blur();
    await expect(frame.getByText("Enter an email address, like name@example.com")).toBeVisible();

    await email.fill("");
    await email.blur();
    await expect(frame.getByText("Enter a contact email")).toBeVisible();
  });

  test("saving with an invalid value shows every error and does not save", async ({ page }) => {
    await page.goto("/gallery/settings-page");
    const frame = previewFrame(page);

    await frame.getByRole("textbox", { name: "Business name" }).fill("");
    await frame.getByRole("textbox", { name: "Contact email" }).fill("");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(frame.getByText("Enter a business name")).toBeVisible();
    await expect(frame.getByText("Enter a contact email")).toBeVisible();
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();
    await expect(frame.getByRole("status").filter({ hasText: "Settings saved" })).toHaveCount(0);
  });
});

test.describe("a save that fails validation", () => {
  test("moves focus to the first invalid field, and its error is the field's accessible description", async ({ page }) => {
    await page.goto("/gallery/settings-page");
    const frame = previewFrame(page);
    const businessName = frame.getByRole("textbox", { name: "Business name" });

    await businessName.fill("");
    await frame.getByRole("textbox", { name: "Contact email" }).fill("");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(businessName).toBeFocused();
    await expect(businessName).toHaveAccessibleDescription("Enter a business name");
  });

  test("skips a valid field and focuses the first one that is invalid", async ({ page }) => {
    await page.goto("/gallery/settings-page");
    const frame = previewFrame(page);
    const email = frame.getByRole("textbox", { name: "Contact email" });

    await email.fill("not-an-email");
    await frame.getByRole("button", { name: "Save", exact: true }).click();

    await expect(email).toBeFocused();
    await expect(email).toHaveAccessibleDescription(/Enter an email address, like name@example.com/);
  });
});

test.describe("connected accounts and tools", () => {
  test("Connect turns into a Disconnect action and a Connected badge", async ({ page }) => {
    await page.goto("/gallery/settings-page");
    const frame = previewFrame(page);

    await frame.getByRole("button", { name: "Connect", exact: true }).click();

    await expect(frame.getByText("Connected", { exact: true })).toBeVisible();
    await expect(frame.getByRole("button", { name: "Disconnect" })).toBeVisible();
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
  });

  test("Reset asks for confirmation in a modal, and Cancel closes it", async ({ page }) => {
    await page.goto("/gallery/settings-page");
    const frame = previewFrame(page);

    await frame.getByRole("button", { name: "Reset", exact: true }).click();

    await expect(frame.getByRole("heading", { name: "Reset app settings", level: 2 })).toBeVisible();
    await expect(frame.getByText("Your settings go back to their defaults")).toBeVisible();

    await frame.getByRole("button", { name: "Cancel" }).click();
    await expect(frame.getByText("Your settings go back to their defaults")).toBeHidden();
  });

  test("confirming Reset puts the saved settings back and drops unsaved changes", async ({ page }) => {
    await page.goto("/gallery/settings-page");
    const frame = previewFrame(page);
    await frame.getByRole("textbox", { name: "Phone" }).fill("+1 555 0199");
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeVisible();

    await frame.getByRole("button", { name: "Reset", exact: true }).click();
    await frame.getByRole("button", { name: "Reset settings" }).click();

    await expect(frame.getByRole("textbox", { name: "Phone" })).toHaveValue("+1 555 0100");
    await expect(frame.getByRole("region", { name: "Save bar" })).toBeHidden();
  });
});

test.describe("the width switch", () => {
  test("keeps every section in one column on mobile", async ({ page }) => {
    await page.goto("/gallery/settings-page?width=mobile");
    const frame = previewFrame(page);

    await expect(frame.getByRole("textbox", { name: "Business name" })).toBeVisible();
    const frameBox = await page.locator('iframe[title="Settings page preview"]').boundingBox();
    const field = await frame.getByRole("textbox", { name: "Business name" }).boundingBox();
    expect((field?.x ?? 0) + (field?.width ?? 0)).toBeLessThanOrEqual((frameBox?.x ?? 0) + (frameBox?.width ?? 0));
  });
});

test.describe("the copy buttons", () => {
  test("Copy code puts the template's code on the clipboard", async ({ page }) => {
    await page.goto("/gallery/settings-page");

    await page.getByRole("button", { name: "Copy code" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("export function SettingsPage(");
    expect(copied).toContain('from "@/hooks/use-save-bar-form"');
  });

  test("Copy prompt for your agent copies one line that names the template and get_template", async ({ page }) => {
    await page.goto("/gallery/settings-page");

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).not.toContain("\n");
    expect(copied).toContain("settings-page");
    expect(copied).toContain("get_template");
  });
});
