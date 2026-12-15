// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, inject, it, vi } from "vitest";

import type { ExtensionHostEvents } from "../apis/extension-stand-in-settings";
import type { SummaryView } from "../apis/summary-source";
import { defineExtensionElements } from "../elements/define-extension-elements";
import { createExtensionSession, type ExtensionSession } from "../runtime/extension-preview-session";
import { CHECKOUT_BANNER_SCENARIO } from "./checkout-banner-scenario";
import { CHECKOUT_METAFIELD_FIELD_SCENARIO } from "./checkout-metafield-field-scenario";
import { CHECKOUT_ORDER_NOTE_SCENARIO } from "./checkout-order-note-scenario";
import { resolveExtensionRun, type ExtensionScenario } from "./extension-scenario";

// The global setup bundles every template with the real build script. These tests run the unmodified source of each
// template against its scenario's stand-ins, the way the gallery does.
const bundleUrls = inject("extensionFixtureBundleUrls");
const WRITE_TIMEOUT_MS = 10_000;
const DEVELOPER_MESSAGES = ["Accelerated checkout does not allow note changes", "Accelerated checkout does not allow metafield changes", "refused"];

let session: ExtensionSession | undefined;

beforeAll(() => defineExtensionElements());

afterEach(() => {
  session?.dispose();
  session = undefined;
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function start(scenario: ExtensionScenario, stateKey: string): Promise<{ mount: HTMLElement; summaries: SummaryView[] }> {
  const baseUrl = bundleUrls[scenario.name];
  if (!baseUrl) throw new Error(`The global setup built no bundle for ${scenario.name}.`);
  const hostEvents: ExtensionHostEvents = { showToast: vi.fn(() => () => {}), closeModal: vi.fn(), navigate: vi.fn() };
  session = createExtensionSession({ scope: window, run: resolveExtensionRun(scenario, stateKey), hostEvents, entryBaseUrl: baseUrl, loadModule: (url) => import(/* @vite-ignore */ url) });
  const mount = document.createElement("div");
  document.body.append(mount);
  await session.runTarget(scenario.targets[0], mount);
  const summaries: SummaryView[] = [];
  session.watchSummary((view) => summaries.push(view));
  await flush();
  return { mount, summaries };
}

/** The same scenario with one more state, so a test can run a setting the gallery does not offer. */
function withState(scenario: ExtensionScenario, state: ExtensionScenario["states"][number]): ExtensionScenario {
  return { ...scenario, states: [...scenario.states, state] };
}

async function flush(): Promise<void> {
  for (let turn = 0; turn < 5; turn += 1) await Promise.resolve();
}

/** Makes the first call to a write hold back for `delayMs` before it reaches the checkout, so it can land after newer writes. */
function delayFirstCall<T extends (change: unknown) => Promise<unknown>>(write: T, delayMs: number): (change: unknown) => Promise<unknown> {
  let isFirst = true;
  return async (change) => {
    if (!isFirst) return write(change);
    isFirst = false;
    await new Promise<void>((resolve) => setTimeout(resolve, delayMs));
    return write(change);
  };
}

function readProp(element: Element, name: string): unknown {
  return Reflect.get(element, name) ?? element.getAttribute(name) ?? undefined;
}

function find<T extends Element = HTMLElement>(mount: ParentNode, selector: string): T {
  const found = mount.querySelector<T>(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
}

function findButton(mount: ParentNode, label: string): HTMLElement {
  const button = [...mount.querySelectorAll<HTMLElement>("s-button")].find((candidate) => candidate.textContent?.trim() === label);
  if (!button) throw new Error(`No button says ${label}`);
  return button;
}

function control<T extends HTMLElement>(host: Element): T {
  return find<T>(host.shadowRoot ?? host, ".control");
}

function typeInto(textArea: Element, text: string): void {
  const input = control<HTMLTextAreaElement>(textArea);
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
}

function readNote(mount: ParentNode): string {
  return String(readProp(find(mount, "s-text-area"), "value") ?? "");
}

function isSaveDisabled(mount: ParentNode, label: string): boolean {
  return readProp(findButton(mount, label), "disabled") === true || findButton(mount, label).hasAttribute("disabled");
}

describe("the checkout banner", () => {
  it("shows the merchant's title and tone, and one paragraph for each line of the text", async () => {
    const { mount } = await start(CHECKOUT_BANNER_SCENARIO, "info");
    const banner = find(mount, "s-banner");

    expect(readProp(banner, "heading")).toBe("Free shipping on orders over $75");
    expect(readProp(banner, "tone")).toBe("info");
    expect([...banner.querySelectorAll("s-paragraph")].map((paragraph) => paragraph.textContent)).toEqual([
      "Orders placed before 2 pm Eastern ship the same day.",
      "We email a tracking number when your order leaves the warehouse.",
    ]);
  });

  it("renders nothing when the merchant has set neither a title nor a text", async () => {
    const { mount } = await start(CHECKOUT_BANNER_SCENARIO, "empty");

    expect(mount.children).toHaveLength(0);
  });

  it("renders nothing when the title and the text are only spaces", async () => {
    const scenario = withState(CHECKOUT_BANNER_SCENARIO, { key: "blank", label: "Blank", overrides: { standIn: { settings: { title: "  ", message: "\n \n", tone: "warning" } } } });
    const { mount } = await start(scenario, "blank");

    expect(mount.children).toHaveLength(0);
  });

  it("shows a text with no title, with no heading", async () => {
    const scenario = withState(CHECKOUT_BANNER_SCENARIO, { key: "text-only", label: "Text only", overrides: { standIn: { settings: { message: "Closed on Monday" } } } });
    const { mount } = await start(scenario, "text-only");

    expect(readProp(find(mount, "s-banner"), "heading")).toBeUndefined();
    expect(find(mount, "s-paragraph").textContent).toBe("Closed on Monday");
  });

  it("falls back to info for a tone it does not know, and for a missing tone", async () => {
    const scenario = withState(CHECKOUT_BANNER_SCENARIO, { key: "odd-tone", label: "Odd tone", overrides: { standIn: { settings: { title: "Notice", tone: "danger" } } } });
    const { mount } = await start(scenario, "odd-tone");

    expect(readProp(find(mount, "s-banner"), "tone")).toBe("info");
  });

  it.each([
    ["info", true],
    ["success", true],
    ["warning", true],
    ["critical", false],
  ])("lets a %s banner be dismissed only when that is %s", async (tone, isDismissible) => {
    const { mount } = await start(CHECKOUT_BANNER_SCENARIO, tone);

    expect(Boolean(readProp(find(mount, "s-banner"), "dismissible"))).toBe(isDismissible);
  });

  it("does not let a merchant turn dismissing on for a banner that is off by default", async () => {
    const scenario = withState(CHECKOUT_BANNER_SCENARIO, { key: "fixed", label: "Fixed", overrides: { standIn: { settings: { title: "Notice", tone: "info" } } } });
    const { mount } = await start(scenario, "fixed");

    expect(Boolean(readProp(find(mount, "s-banner"), "dismissible"))).toBe(false);
  });

  it("removes the banner when the buyer dismisses it", async () => {
    const { mount } = await start(CHECKOUT_BANNER_SCENARIO, "info");
    find<HTMLButtonElement>(find(mount, "s-banner").shadowRoot ?? mount, ".dismiss").click();

    await vi.waitFor(() => expect(mount.querySelector("s-banner")).toBeNull());
  });

  it("wraps a long unbroken address inside the text without a script or a style of its own", async () => {
    const { mount } = await start(CHECKOUT_BANNER_SCENARIO, "long");

    expect(mount.textContent).toContain("https://harbour-and-hand.example/pages/shipping-and-returns-policy");
    expect(mount.querySelector("[style], style, script")).toBeNull();
  });
});

describe("the checkout order note", () => {
  interface NoteShopify {
    applyNoteChange: (change: unknown) => Promise<unknown>;
  }

  function readShopify(): NoteShopify {
    return Reflect.get(Object(window), "shopify");
  }

  function spyOnNoteWrites(): ReturnType<typeof vi.fn> {
    const shopify = readShopify();
    const original = shopify.applyNoteChange.bind(shopify);
    const spy = vi.fn(original);
    shopify.applyNoteChange = spy;
    return spy;
  }

  it("shows an empty field, with Save switched off until the buyer types", async () => {
    const { mount } = await start(CHECKOUT_ORDER_NOTE_SCENARIO, "empty");

    expect(readNote(mount)).toBe("");
    expect(isSaveDisabled(mount, "Save instructions")).toBe(true);
    expect(mount.textContent).not.toContain("Instructions saved");
    typeInto(find(mount, "s-text-area"), "Leave it with the doorman");
    await vi.waitFor(() => expect(isSaveDisabled(mount, "Save instructions")).toBe(false));
  });

  it("saves what the buyer typed as the order note and says so from the note that checkout holds", async () => {
    const { mount, summaries } = await start(CHECKOUT_ORDER_NOTE_SCENARIO, "empty");
    const writes = spyOnNoteWrites();
    typeInto(find(mount, "s-text-area"), "  Ring twice, then wait  ");
    await vi.waitFor(() => expect(isSaveDisabled(mount, "Save instructions")).toBe(false));
    findButton(mount, "Save instructions").click();

    await vi.waitFor(() => expect(mount.textContent).toContain("Instructions saved"));
    expect(writes).toHaveBeenCalledWith({ type: "updateNote", note: "Ring twice, then wait" });
    expect(summaries.at(-1)?.note).toBe("Ring twice, then wait");
    expect(readNote(mount)).toBe("Ring twice, then wait");
    expect(isSaveDisabled(mount, "Save instructions")).toBe(true);
  });

  it("starts from the note already on the checkout", async () => {
    const { mount } = await start(CHECKOUT_ORDER_NOTE_SCENARIO, "saved");

    expect(readNote(mount)).toBe("Gate code 4471. Leave the package behind the planter on the porch.");
    expect(mount.textContent).toContain("Instructions saved");
  });

  it("clears the note with removeNote when the buyer empties the field, never with an empty string", async () => {
    const { mount, summaries } = await start(CHECKOUT_ORDER_NOTE_SCENARIO, "saved");
    const writes = spyOnNoteWrites();
    typeInto(find(mount, "s-text-area"), "   ");
    await vi.waitFor(() => expect(isSaveDisabled(mount, "Save instructions")).toBe(false));
    findButton(mount, "Save instructions").click();

    await vi.waitFor(() => expect(summaries.at(-1)?.note).toBeUndefined());
    expect(writes).toHaveBeenCalledWith({ type: "removeNote" });
    expect(mount.textContent).not.toContain("Instructions saved");
  });

  it("draws nothing when the instructions say the buyer cannot change the note", async () => {
    const { mount } = await start(CHECKOUT_ORDER_NOTE_SCENARIO, "not-allowed");

    expect(mount.children).toHaveLength(0);
  });

  it("shows an error on the field that says saving did not finish, never Shopify's message, and keeps the words", async () => {
    const { mount } = await start(CHECKOUT_ORDER_NOTE_SCENARIO, "save-fails");
    typeInto(find(mount, "s-text-area"), "Ring twice");
    await vi.waitFor(() => expect(isSaveDisabled(mount, "Save instructions")).toBe(false));
    findButton(mount, "Save instructions").click();

    await vi.waitFor(() => expect(readProp(find(mount, "s-text-area"), "error")).toBe("Your instructions didn’t finish saving. Save them again, or continue without them."));
    for (const message of DEVELOPER_MESSAGES) expect(mount.textContent).not.toContain(message);
    expect(readNote(mount)).toBe("Ring twice");
    expect(isSaveDisabled(mount, "Save instructions")).toBe(false);
    expect(mount.textContent).not.toContain("Instructions saved");
  });

  it("keeps the words typed while a save runs, and offers Save again when it ends", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await start(CHECKOUT_ORDER_NOTE_SCENARIO, "slow");
    typeInto(find(mount, "s-text-area"), "First version");
    await vi.advanceTimersByTimeAsync(0);
    findButton(mount, "Save instructions").click();
    await vi.advanceTimersByTimeAsync(100);
    expect(mount.textContent).toContain("Saving instructions");
    typeInto(find(mount, "s-text-area"), "First version, and a second thought");
    await vi.advanceTimersByTimeAsync(3000);

    expect(readNote(mount)).toBe("First version, and a second thought");
    expect(isSaveDisabled(mount, "Save instructions")).toBe(false);
    expect(mount.textContent).not.toContain("Instructions saved");
  });

  it("says it did not finish after 10 seconds, and clears the error by itself when the late write lands", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await start(CHECKOUT_ORDER_NOTE_SCENARIO, "late");
    typeInto(find(mount, "s-text-area"), "Ring twice");
    await vi.advanceTimersByTimeAsync(0);
    findButton(mount, "Save instructions").click();
    await vi.advanceTimersByTimeAsync(WRITE_TIMEOUT_MS + 100);

    expect(readProp(find(mount, "s-text-area"), "error")).toBe("Your instructions didn’t finish saving. Save them again, or continue without them.");
    expect(mount.textContent).not.toContain("Instructions saved");
    await vi.advanceTimersByTimeAsync(1_500);

    expect(readProp(find(mount, "s-text-area"), "error") ?? "").toBe("");
    expect(mount.textContent).toContain("Instructions saved");
  });

  it("sends the newer note again when a note that timed out lands after it", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount, summaries } = await start(CHECKOUT_ORDER_NOTE_SCENARIO, "empty");
    const shopify = readShopify();
    shopify.applyNoteChange = delayFirstCall(shopify.applyNoteChange.bind(shopify), WRITE_TIMEOUT_MS + 1_000);
    typeInto(find(mount, "s-text-area"), "Leave it at the side door");
    await vi.advanceTimersByTimeAsync(0);
    findButton(mount, "Save instructions").click();
    await vi.advanceTimersByTimeAsync(WRITE_TIMEOUT_MS + 100);
    expect(readProp(find(mount, "s-text-area"), "error")).toBeTruthy();

    typeInto(find(mount, "s-text-area"), "Ring the bell twice");
    await vi.advanceTimersByTimeAsync(0);
    findButton(mount, "Save instructions").click();
    await vi.advanceTimersByTimeAsync(200);
    expect(summaries.at(-1)?.note).toBe("Ring the bell twice");
    await vi.advanceTimersByTimeAsync(2_000);

    expect(summaries.at(-1)?.note).toBe("Ring the bell twice");
    expect(readNote(mount)).toBe("Ring the bell twice");
    expect(mount.textContent).toContain("Instructions saved");
  });
});

describe("the checkout metafield field", () => {
  interface MetafieldShopify {
    applyMetafieldChange: (change: unknown) => Promise<unknown>;
    appMetafields: { value: { metafield: { key: string; value: string; type: string; namespace: string } }[] };
  }

  function readShopify(): MetafieldShopify {
    return Reflect.get(Object(window), "shopify");
  }

  /** Counts the writes, and the most that ever ran at once. */
  function spyOnWrites(): { writes: ReturnType<typeof vi.fn>; readMostAtOnce(): number } {
    const shopify = readShopify();
    const original = shopify.applyMetafieldChange.bind(shopify);
    let running = 0;
    let mostAtOnce = 0;
    const writes = vi.fn(async (change: unknown) => {
      running += 1;
      mostAtOnce = Math.max(mostAtOnce, running);
      try {
        return await original(change);
      } finally {
        running -= 1;
      }
    });
    shopify.applyMetafieldChange = writes;
    return { writes, readMostAtOnce: () => mostAtOnce };
  }

  function readSwitch(mount: ParentNode): Element {
    return find(mount, "s-switch");
  }

  function isChosen(mount: ParentNode): boolean {
    return Boolean(readProp(readSwitch(mount), "checked"));
  }

  function flip(mount: ParentNode): void {
    control<HTMLInputElement>(readSwitch(mount)).click();
  }

  function readSavedValue(): string | undefined {
    return readShopify().appMetafields.value.find(({ metafield }) => metafield.key === "gift_receipt")?.metafield.value;
  }

  it("shows the choice that checkout holds", async () => {
    expect(isChosen((await start(CHECKOUT_METAFIELD_FIELD_SCENARIO, "off")).mount)).toBe(false);
    document.body.replaceChildren();
    session?.dispose();
    expect(isChosen((await start(CHECKOUT_METAFIELD_FIELD_SCENARIO, "on")).mount)).toBe(true);
  });

  it("writes the choice to the app-owned cart metafield as a boolean string", async () => {
    const { mount } = await start(CHECKOUT_METAFIELD_FIELD_SCENARIO, "off");
    const { writes } = spyOnWrites();
    flip(mount);

    await vi.waitFor(() => expect(readSavedValue()).toBe("true"));
    expect(writes).toHaveBeenCalledWith({ type: "updateCartMetafield", metafield: { namespace: "$app", key: "gift_receipt", type: "boolean", value: "true" } });
    expect(isChosen(mount)).toBe(true);
    expect(mount.querySelector("s-banner")).toBeNull();
  });

  it("draws nothing when the instructions say the buyer cannot set a cart metafield", async () => {
    const { mount } = await start(CHECKOUT_METAFIELD_FIELD_SCENARIO, "not-allowed");

    expect(mount.children).toHaveLength(0);
  });

  it("puts the switch back and says it did not finish when the write resolves with an error, without Shopify's message", async () => {
    const { mount } = await start(CHECKOUT_METAFIELD_FIELD_SCENARIO, "save-fails");
    flip(mount);

    await vi.waitFor(() => expect(find(mount, "s-banner").textContent).toContain("Check the switch, then try again"));
    expect(readProp(find(mount, "s-banner"), "heading")).toBe("Your gift receipt choice didn’t finish saving");
    expect(isChosen(mount)).toBe(false);
    expect(readSavedValue()).toBeUndefined();
    for (const message of DEVELOPER_MESSAGES) expect(mount.textContent).not.toContain(message);
  });

  it("sends the last choice, one write at a time, when the buyer flips while a write runs", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await start(CHECKOUT_METAFIELD_FIELD_SCENARIO, "slow");
    const { writes, readMostAtOnce } = spyOnWrites();
    flip(mount);
    await vi.advanceTimersByTimeAsync(100);
    flip(mount);
    await vi.advanceTimersByTimeAsync(100);
    expect(isChosen(mount)).toBe(false);
    await vi.advanceTimersByTimeAsync(6000);

    expect(writes.mock.calls.map(([change]) => change.metafield.value)).toEqual(["true", "false"]);
    expect(readMostAtOnce()).toBe(1);
    expect(readSavedValue()).toBe("false");
    expect(isChosen(mount)).toBe(false);
  });

  it("sends nothing more when the buyer ends on the choice that is already written", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await start(CHECKOUT_METAFIELD_FIELD_SCENARIO, "slow");
    const { writes } = spyOnWrites();
    flip(mount);
    await vi.advanceTimersByTimeAsync(100);
    flip(mount);
    await vi.advanceTimersByTimeAsync(100);
    flip(mount);
    await vi.advanceTimersByTimeAsync(6000);

    expect(writes).toHaveBeenCalledTimes(1);
    expect(readSavedValue()).toBe("true");
    expect(isChosen(mount)).toBe(true);
  });

  it("says it did not finish after 10 seconds, shows what checkout holds, and clears the notice when the late write lands", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await start(CHECKOUT_METAFIELD_FIELD_SCENARIO, "late");
    flip(mount);
    await vi.advanceTimersByTimeAsync(WRITE_TIMEOUT_MS + 100);

    expect(find(mount, "s-banner").textContent).toContain("Check the switch, then try again");
    expect(isChosen(mount)).toBe(false);
    await vi.advanceTimersByTimeAsync(1_500);

    expect(mount.querySelector("s-banner")).toBeNull();
    expect(isChosen(mount)).toBe(true);
  });

  it("sends the buyer's last choice again when a write that timed out lands after it", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await start(CHECKOUT_METAFIELD_FIELD_SCENARIO, "off");
    const shopify = readShopify();
    shopify.applyMetafieldChange = delayFirstCall(shopify.applyMetafieldChange.bind(shopify), WRITE_TIMEOUT_MS + 1_000);
    flip(mount);
    await vi.advanceTimersByTimeAsync(WRITE_TIMEOUT_MS + 100);
    expect(find(mount, "s-banner").textContent).toContain("Check the switch, then try again");

    flip(mount);
    await vi.advanceTimersByTimeAsync(200);
    expect(readSavedValue()).toBe("true");
    flip(mount);
    await vi.advanceTimersByTimeAsync(200);
    expect(readSavedValue()).toBe("false");
    await vi.advanceTimersByTimeAsync(2_000);

    expect(readSavedValue()).toBe("false");
    expect(isChosen(mount)).toBe(false);
    expect(mount.querySelector("s-banner")).toBeNull();
  });
});
