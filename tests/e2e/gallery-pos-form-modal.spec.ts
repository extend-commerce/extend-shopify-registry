import { expect, test, type FrameLocator, type Locator, type Page } from "@playwright/test";

const TEMPLATE_PAGE = "/gallery/pos-form-modal";
const SAVE_FAILED_HEADING = "Contact note save didn’t finish";
const STATES = [
  { key: "empty", label: "Empty" },
  { key: "filled", label: "Filled" },
  { key: "errors", label: "Validation errors (tap Save)" },
  { key: "saving", label: "Saving (tap Save)" },
  { key: "saved", label: "Saved (tap Save)" },
  { key: "failed", label: "Save refused (tap Save)" },
  { key: "denied", label: "Save denied (tap Save)" },
  { key: "changed", label: "Note changed elsewhere (tap Save)" },
  { key: "loading", label: "Loading" },
  { key: "load-failed", label: "Load fails" },
  { key: "offline", label: "Offline" },
  { key: "no-customer", label: "No customer in the cart" },
  { key: "worst-case", label: "Worst case (tap Save)" },
] as const;
type StateKey = (typeof STATES)[number]["key"];

// The form is longer than the device frame, so a tall window keeps the frame itself in view while a test works the form.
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

// The save button sits in the page's secondary-actions slot, whatever the translation says.
function saveButtonOf(preview: FrameLocator): Locator {
  return preview.locator("s-page > s-button[slot=secondary-actions]");
}

function controlOf(preview: FrameLocator, tag: string): Locator {
  return preview.locator(`${tag} .control`);
}

// A field with nothing to say has no error property at all, so "no error" reads as an empty string.
async function expectNoError(field: Locator): Promise<void> {
  await expect.poll(() => field.evaluate((element) => String(Reflect.get(element, "error") ?? ""))).toBe("");
}

async function waitForForm(preview: FrameLocator): Promise<void> {
  await expect(preview.locator("s-text-field")).toBeVisible();
}

async function chooseMethod(preview: FrameLocator, label: string): Promise<void> {
  await preview.locator("s-choice", { hasText: label }).click();
}

// Picks the 15th of next month in the date field's own calendar, so the date is in the future whenever the test runs.
async function pickFollowUpDate(preview: FrameLocator): Promise<void> {
  await controlOf(preview, "s-date-field").click();
  await preview.locator("s-date-field button.arrow.next").click();
  await preview.locator("s-date-field button.day", { hasText: /^15$/ }).click();
}

async function fillValidNote(preview: FrameLocator): Promise<void> {
  await controlOf(preview, "s-text-field").fill("Prefers calls after 5 pm");
  await chooseMethod(preview, "Phone call");
  await pickFollowUpDate(preview);
  await controlOf(preview, "s-text-area").fill("Asked for a call about the autumn order.");
}

async function frameOf(page: Page) {
  const frame = page.frames().find((candidate) => candidate.url().includes("/preview"));
  if (!frame) throw new Error("The preview frame is not on the page");
  return frame;
}

/**
 * Records the body of every Direct API request the extension sends from now on, so a test can read what Shopify would
 * have received. Call it once something of the extension is on screen: the preview installs its own fetch as it starts.
 */
async function recordRequests(page: Page): Promise<() => Promise<string[]>> {
  const frame = await frameOf(page);
  await frame.evaluate(() => {
    const bodies: string[] = [];
    const originalFetch = window.fetch;
    Reflect.set(window, "recordedBodies", bodies);
    window.fetch = (input, init) => {
      bodies.push(typeof init?.body === "string" ? init.body : "");
      return originalFetch(input, init);
    };
  });
  return () => frame.evaluate(() => Array.from(Reflect.get(window, "recordedBodies")));
}

async function replaceFetch(page: Page, answer: "network-error" | "bad-gateway" | "never"): Promise<void> {
  const frame = await frameOf(page);
  await frame.evaluate((kind) => {
    if (kind === "network-error") window.fetch = () => Promise.reject(new TypeError("Failed to fetch"));
    if (kind === "bad-gateway") window.fetch = () => Promise.resolve(new Response("<html>Bad gateway</html>", { status: 502 }));
    if (kind === "never") window.fetch = () => new Promise<Response>(() => undefined);
  }, answer);
}

async function setConnection(page: Page, isConnected: boolean): Promise<void> {
  const frame = await frameOf(page);
  await frame.evaluate((connected) => {
    const signal = Reflect.get(Reflect.get(Reflect.get(window, "shopify"), "connectivity"), "current");
    signal.value = { internetConnected: connected ? "Connected" : "Disconnected" };
  }, isConnected);
}

test.describe("the gallery index", () => {
  test("lists the template in the POS group with what it is made of, and opens it from its card", async ({ page }) => {
    await page.goto("/gallery");

    const card = page.getByRole("region", { name: "POS" }).getByRole("link", { name: /POS form modal/ });
    await expect(card).toContainText("Modal");
    await card.click();

    await expect(page).toHaveURL(/\/gallery\/pos-form-modal/);
    await expect(page.getByRole("heading", { name: "POS form modal", level: 1 })).toBeVisible();
  });
});

test.describe("the POS form modal page", () => {
  test("shows the form open at once, inside the approximate-preview frame, with its six fields and the one Save button", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    const preview = previewOf(page);

    await expect(page.getByText("Approximate preview, not the POS app")).toBeVisible();
    await expect(page.getByText("Calibrated against a device: no")).toBeVisible();
    await expect(preview.locator("s-page")).toHaveJSProperty("heading", "Contact note");
    await expect(preview.locator("s-text", { hasText: "Note for Jordan Rivera" })).toBeVisible();
    for (const tag of ["s-text-field", "s-choice-list", "s-email-field", "s-number-field", "s-date-field", "s-text-area"]) await expect(preview.locator(tag)).toHaveCount(1);
    await expect(saveButtonOf(preview)).toHaveText("Save note");
    await expect(saveButtonOf(preview)).toHaveJSProperty("disabled", false);
  });

  test("the state switch lists every state and keeps the choice in the address", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    for (const { label } of STATES) await expect(page.getByRole("button", { name: label, exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Filled", exact: true }).click();

    expect(new URL(page.url()).searchParams.get("state")).toBe("filled");
    await expect(controlOf(previewOf(page), "s-text-field")).toHaveValue("Prefers calls after 5 pm");
  });

  test("the device switch changes the frame and the form keeps working on the phone", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);
    await page.getByRole("button", { name: "iPhone" }).click();

    await expect(page.getByTestId("pos-device-frame")).toHaveAttribute("data-device", "iphone");
    await expect(previewOf(page).locator("s-text-field")).toBeVisible();
  });

  test("tapping Save on an empty form sends nothing, marks every field that needs a change and counts them in a banner", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=errors`);
    const preview = previewOf(page);
    await waitForForm(preview);
    const readBodies = await recordRequests(page);

    await saveButtonOf(preview).click();

    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "Fix 4 fields before saving");
    await expect(preview.locator("s-text-field")).toHaveJSProperty("error", "Enter a subject, for example Prefers calls after 5 pm");
    await expect(preview.locator("s-date-field")).toHaveJSProperty("error", "Pick the date to follow up");
    await expect(preview.locator("s-text-area")).toHaveJSProperty("error", "Write the note, for example Asked for a call about the autumn order");
    await expect(preview.locator("s-text", { hasText: "Choose how the customer prefers to be contacted" })).toBeVisible();
    expect(await readBodies()).toEqual([]);
  });

  test("an error shows when staff leave the field, goes on the keystroke that fixes it, and the banner goes with the last one", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=filled`);
    const preview = previewOf(page);
    await waitForForm(preview);
    const subject = controlOf(preview, "s-text-field");

    await subject.fill("");
    await expectNoError(preview.locator("s-text-field"));
    await subject.blur();
    await expect(preview.locator("s-text-field")).toHaveJSProperty("error", "Enter a subject, for example Prefers calls after 5 pm");
    await saveButtonOf(preview).click();
    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "Fix 1 field before saving");
    await subject.fill("Prefers calls");

    await expectNoError(preview.locator("s-text-field"));
    await expect(preview.locator("s-banner")).toHaveCount(0);
  });

  test("asks for an email address when the customer prefers email, and says how to write one", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=filled`);
    const preview = previewOf(page);
    await waitForForm(preview);

    await chooseMethod(preview, "Email");
    await saveButtonOf(preview).click();
    await expect(preview.locator("s-email-field")).toHaveJSProperty("error", "Enter an email address, because the customer prefers email");
    await controlOf(preview, "s-email-field").fill("jordan@");
    await expect(preview.locator("s-email-field")).toHaveJSProperty("error", "Enter an email address like name@example.com");
    await controlOf(preview, "s-email-field").fill("jordan@example.com");

    await expectNoError(preview.locator("s-email-field"));
  });

  test("the stepper moves the attempts one at a time and stops at the limits", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=empty`);
    const preview = previewOf(page);
    await waitForForm(preview);
    const stepper = preview.locator("s-number-field");

    await expect(stepper).toHaveJSProperty("value", "3");
    for (let tap = 0; tap < 4; tap += 1) await preview.locator("s-number-field .increase").click({ force: true });
    await expect(stepper).toHaveJSProperty("value", "5");
    await expect(preview.locator("s-number-field .increase")).toBeDisabled();
    for (let tap = 0; tap < 5; tap += 1) await preview.locator("s-number-field .decrease").click({ force: true });

    await expect(stepper).toHaveJSProperty("value", "1");
    await expect(preview.locator("s-number-field .decrease")).toBeDisabled();
  });

  test("sends the note as one JSON metafield on the customer, then toasts the customer's name and stays on the form", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=saved`);
    const preview = previewOf(page);
    await waitForForm(preview);
    const readBodies = await recordRequests(page);
    await controlOf(preview, "s-email-field").fill("jordan@example.com");
    await controlOf(preview, "s-text-field").fill("Wants a text instead");
    await chooseMethod(preview, "Text message");

    await saveButtonOf(preview).click();

    await expect(preview.getByRole("status")).toHaveText("Contact note saved for Jordan Rivera");
    await expect(preview.locator("s-page")).toHaveCount(1);
    await expect(controlOf(preview, "s-text-field")).toHaveValue("Wants a text instead");
    const mutation = (await readBodies()).find((body) => body.includes("mutation SaveContactNote"));
    const [metafield] = JSON.parse(mutation ?? "{}").variables.metafields;
    expect(metafield).toMatchObject({ ownerId: "gid://shopify/Customer/1001", namespace: "custom", key: "contact_note", type: "json" });
    expect(JSON.parse(metafield.value)).toMatchObject({ subject: "Wants a text instead", method: "text", email: "jordan@example.com", attempts: 2 });
  });

  test("saves a note filled in from empty, with a date picked in the calendar", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=empty`);
    const preview = previewOf(page);
    await waitForForm(preview);

    await fillValidNote(preview);
    await expect(preview.locator("s-date-field button.control")).toHaveText(/15, \d{4}$/);
    await saveButtonOf(preview).click();

    await expect(preview.getByRole("status")).toHaveText("Contact note saved for Jordan Rivera");
    await expect(preview.locator("s-banner")).toHaveCount(0);
  });

  test("shows loading on Save while the request runs, and the second tap cannot send it twice", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=saving`);
    const preview = previewOf(page);
    await waitForForm(preview);
    const readBodies = await recordRequests(page);

    await saveButtonOf(preview).click();
    await expect(saveButtonOf(preview)).toHaveJSProperty("loading", true);
    await saveButtonOf(preview).click({ force: true });

    await expect(preview.getByRole("status")).toHaveText("Contact note saved for Jordan Rivera");
    await expect(saveButtonOf(preview)).toHaveJSProperty("loading", false);
    expect((await readBodies()).filter((body) => body.includes("mutation SaveContactNote"))).toHaveLength(1);
  });

  test("a refused save shows the banner and keeps what staff typed, and the next Save clears the banner", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=failed`);
    const preview = previewOf(page);
    await waitForForm(preview);
    await controlOf(preview, "s-text-field").fill("A new subject");

    await saveButtonOf(preview).click();

    await expect(preview.locator("s-banner")).toHaveJSProperty("tone", "critical");
    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", SAVE_FAILED_HEADING);
    await expect(preview.locator("s-banner")).toContainText("Details: The metafield value is not valid JSON.");
    await expect(controlOf(preview, "s-text-field")).toHaveValue("A new subject");
    await expect(preview.getByRole("status")).toHaveCount(0);
    await expect(saveButtonOf(preview)).toHaveJSProperty("loading", false);
    await expect(saveButtonOf(preview)).toHaveJSProperty("disabled", false);
  });

  test("a request answered with GraphQL errors shows Shopify's message", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=denied`);
    const preview = previewOf(page);
    await waitForForm(preview);

    await saveButtonOf(preview).click();

    await expect(preview.locator("s-banner")).toContainText("Details: Access denied for metafieldsSet field. Required access: write_customers access scope.");
  });

  test("a save that never reaches Shopify shows the connection reason and keeps the values", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=filled`);
    const preview = previewOf(page);
    await waitForForm(preview);
    await replaceFetch(page, "network-error");

    await saveButtonOf(preview).click();

    await expect(preview.locator("s-banner")).toContainText("Details: The connection dropped");
    await expect(controlOf(preview, "s-text-field")).toHaveValue("Prefers calls after 5 pm");
  });

  test("a save answered with an HTTP error page shows that the server returned an error", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=filled`);
    const preview = previewOf(page);
    await waitForForm(preview);
    await replaceFetch(page, "bad-gateway");

    await saveButtonOf(preview).click();

    await expect(preview.locator("s-banner")).toContainText("Details: Shopify’s server returned an error");
  });

  test("a save that gets no answer turns into the failed banner after 10 seconds, with Save usable again", async ({ page }) => {
    await page.clock.install();
    await page.goto(`${TEMPLATE_PAGE}?state=filled`);
    const preview = previewOf(page);
    await waitForForm(preview);
    await replaceFetch(page, "never");

    await saveButtonOf(preview).click();
    await expect(saveButtonOf(preview)).toHaveJSProperty("loading", true);
    await page.clock.fastForward(10_000);

    await expect(preview.locator("s-banner")).toContainText("Details: Shopify took too long to answer");
    await expect(saveButtonOf(preview)).toHaveJSProperty("loading", false);
    await expect(controlOf(preview, "s-text-field")).toHaveValue("Prefers calls after 5 pm");
  });

  test("a lost connection keeps every typed value and turns Save off, and it comes back with the connection", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=empty`);
    const preview = previewOf(page);
    await waitForForm(preview);
    await controlOf(preview, "s-text-field").fill("Typed while online");
    await controlOf(preview, "s-text-area").fill("A note typed while online");

    await setConnection(page, false);

    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "You’re offline");
    await expect(preview.locator("s-banner")).toHaveJSProperty("tone", "warning");
    await expect(saveButtonOf(preview)).toHaveJSProperty("disabled", true);
    await expect(controlOf(preview, "s-text-field")).toHaveValue("Typed while online");
    await expect(controlOf(preview, "s-text-area")).toHaveValue("A note typed while online");
    await setConnection(page, true);

    await expect(preview.locator("s-banner")).toHaveCount(0);
    await expect(saveButtonOf(preview)).toHaveJSProperty("disabled", false);
    await expect(controlOf(preview, "s-text-field")).toHaveValue("Typed while online");
  });

  test("Try again asks Shopify for the customer a second time", async ({ page }) => {
    await page.goto(`${TEMPLATE_PAGE}?state=load-failed`);
    const preview = previewOf(page);
    await expect(preview.locator("s-empty-state")).toHaveJSProperty("heading", "Contact note didn’t load");
    const readBodies = await recordRequests(page);

    await preview.locator("s-empty-state s-button", { hasText: "Try again" }).click();

    await expect.poll(async () => (await readBodies()).length).toBe(1);
    await expect(preview.locator("s-empty-state")).toHaveJSProperty("heading", "Contact note didn’t load");
  });

  test("copy buttons put the agent prompt with surface pos, and the file shown, on the clipboard", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await page.getByRole("button", { name: "Copy prompt for your agent" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `Build this extension from Polish's pos-form-modal template: call get_template with name "pos-form-modal" on the Polish MCP, then call start_here with surface "pos" and follow it.`,
    );

    await page.getByRole("button", { name: "Copy code" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("shopify:admin/api/graphql.json");
  });

  test("the code panel labels the file with its extension target, and the config as not installed", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    await expect(page.getByRole("tab", { name: "FormModal.tsx" })).toBeVisible();
    await expect(page.getByText("pos.home.modal.render", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "shopify.extension.toml" }).click();
    await expect(page.getByText("Not installed: the CLI writes this file")).toBeVisible();
  });

  test("lists its notes, with the customer decision and the reason the form stays open, and its rules", async ({ page }) => {
    await page.goto(TEMPLATE_PAGE);

    const notes = page.getByRole("region", { name: "Notes" });
    await expect(notes).toContainText("shopify.cart.current.value.customer");
    await expect(notes).toContainText("window.close()");
    await expect(page.getByRole("region", { name: "Rules it follows" })).toContainText("POS-FRM-04");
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
  const emptyState = preview.locator("s-empty-state");
  if (key === "empty") {
    await waitForForm(preview);
    await expect(controlOf(preview, "s-text-field")).toHaveValue("");
    await expect(preview.locator("s-choice-list")).toHaveJSProperty("values", []);
  }
  if (key === "filled") {
    await waitForForm(preview);
    await expect(controlOf(preview, "s-text-field")).toHaveValue("Prefers calls after 5 pm");
    await expect(preview.locator("s-choice-list")).toHaveJSProperty("values", ["phone"]);
  }
  if (key === "errors") {
    await waitForForm(preview);
    await saveButtonOf(preview).click();
    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "Fix 4 fields before saving");
  }
  if (key === "saving") {
    await waitForForm(preview);
    await saveButtonOf(preview).click();
    await expect(saveButtonOf(preview)).toHaveJSProperty("loading", true);
  }
  if (key === "saved") {
    await waitForForm(preview);
    await saveButtonOf(preview).click();
    await expect(preview.getByRole("status")).toHaveText("Contact note saved for Jordan Rivera");
  }
  if (key === "failed") {
    await waitForForm(preview);
    await saveButtonOf(preview).click();
    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", SAVE_FAILED_HEADING);
  }
  if (key === "denied") {
    await waitForForm(preview);
    await saveButtonOf(preview).click();
    await expect(preview.locator("s-banner")).toContainText("Access denied for metafieldsSet field");
  }
  if (key === "changed") {
    await waitForForm(preview);
    await saveButtonOf(preview).click();
    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "This note changed after you opened it");
  }
  if (key === "loading") {
    await expect(preview.locator("s-spinner")).toHaveJSProperty("accessibilityLabel", "Loading contact note");
    await expect(saveButtonOf(preview)).toHaveJSProperty("disabled", true);
  }
  if (key === "load-failed") {
    await expect(emptyState).toHaveJSProperty("heading", "Contact note didn’t load");
    await expect(emptyState).toHaveJSProperty("subheading", "Check the connection and try again. Details: The customer service is down");
  }
  if (key === "offline") {
    await expect(emptyState).toHaveJSProperty("heading", "You’re offline");
    await expect(saveButtonOf(preview)).toHaveJSProperty("disabled", true);
  }
  if (key === "no-customer") {
    await expect(emptyState).toHaveJSProperty("heading", "No customer in the cart");
    await expect(preview.locator("s-text-field")).toHaveCount(0);
  }
  if (key === "worst-case") {
    await waitForForm(preview);
    await expect(preview.locator("s-text", { hasText: "Note for Alexandria Montgomery-Featherstonehaugh" })).toBeVisible();
    await saveButtonOf(preview).click();
    await expect(preview.locator("s-banner")).toHaveJSProperty("heading", "Fix 2 fields before saving");
  }
}
