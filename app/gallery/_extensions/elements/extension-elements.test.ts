// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { PosElement } from "../../_pos/elements/pos-element";
import { ACCOUNT_ACTION_CLOSE_EVENT } from "./account-action-events";
import { defineExtensionElements, EXTENSION_ELEMENT_CLASSES } from "./define-extension-elements";

beforeAll(() => defineExtensionElements());

afterEach(() => {
  document.body.replaceChildren();
});

async function mount<T extends PosElement>(tag: string, props: Record<string, unknown> = {}): Promise<T> {
  const element = document.createElement(tag) as T;
  Object.assign(element, props);
  document.body.append(element);
  await element.updateComplete;
  return element;
}

async function mountInSlot<T extends PosElement>(tag: string, slot: string, props: Record<string, unknown> = {}): Promise<T> {
  const element = document.createElement(tag) as T;
  element.setAttribute("slot", slot);
  Object.assign(element, props);
  document.body.append(element);
  await element.updateComplete;
  return element;
}

function hostStyle(element: PosElement): string {
  return element.shadowRoot?.querySelectorAll("style")[1]?.textContent ?? "";
}

function responsiveStyle(element: PosElement): string {
  return element.shadowRoot?.querySelector("style.responsive")?.textContent ?? "";
}

describe("the extension elements", () => {
  it("defines every tag once, each with a shadow root", async () => {
    const tags = EXTENSION_ELEMENT_CLASSES.map((elementClass) => elementClass.spec.tag);
    expect(new Set(tags).size).toBe(tags.length);
    expect(tags).toHaveLength(69);
    expect(tags.every((tag) => customElements.get(tag) !== undefined)).toBe(true);
    const box = await mount("s-box");
    expect(box.shadowRoot).not.toBeNull();
  });

  it("defines nothing twice when the definer runs again", () => {
    expect(() => defineExtensionElements()).not.toThrow();
  });
});

describe("layout", () => {
  it("writes padding and a container query from the look tokens", async () => {
    const box = await mount("s-box", { padding: "large none" });
    expect(hostStyle(box)).toContain("padding-block-start: var(--ext-space-large) !important");
    const responsive = await mount("s-box", { padding: "@container (inline-size <= 300px) none, base" });
    expect(hostStyle(responsive)).toContain("var(--ext-space-base)");
    expect(responsiveStyle(responsive)).toContain("@container (inline-size <= 300px)");
  });

  it("rejects a padding value the types do not allow", () => {
    const box = document.createElement("s-box");
    expect(() => Reflect.set(box, "padding", "enormous")).toThrow(RangeError);
  });

  it("names a query container s-default plus the given name", async () => {
    const container = await mount("s-query-container", { containerName: "offer" });
    expect(hostStyle(container)).toContain("container-name: s-default offer");
    expect(container.shadowRoot?.textContent).toContain("container-type: inline-size");
  });

  it("scrolls on the block and inline axes", async () => {
    const scrollBox = await mount("s-scroll-box", { overflow: "hidden auto" });
    expect(hostStyle(scrollBox)).toContain("overflow-block: hidden");
    expect(hostStyle(scrollBox)).toContain("overflow-inline: auto");
  });

  it("draws a section heading and drops its padding when asked", async () => {
    const section = await mount("s-section", { heading: "Delivery", padding: "none" });
    expect(section.shadowRoot?.querySelector("h2")?.textContent).toBe("Delivery");
    expect(hostStyle(section)).toContain("padding: 0");
  });

  it("draws a vertical divider when its direction is block", async () => {
    const divider = await mount("s-divider", { direction: "block" });
    expect(hostStyle(divider)).toContain("inline-size: var(--ext-size-divider)");
  });
});

describe("text", () => {
  it("draws strong text in the strong weight and a critical tone in the critical colour", async () => {
    const text = await mount("s-text", { type: "strong", tone: "critical" });
    expect(text.shadowRoot?.querySelector("strong")).not.toBeNull();
    expect(hostStyle(text)).toContain("var(--ext-color-critical-text)");
  });

  it("uses a real heading until the role removes it", async () => {
    const heading = await mount("s-heading");
    expect(heading.shadowRoot?.querySelector("h2")).not.toBeNull();
    expect(heading.getAttribute("role")).toBeNull();
    Object.assign(heading, { accessibilityRole: "none" });
    await heading.updateComplete;
    expect(heading.shadowRoot?.querySelector("h2")).toBeNull();
    expect(heading.getAttribute("aria-hidden")).toBe("true");
  });

  it("puts the expansion on an abbreviation and the machine time on s-time", async () => {
    const abbreviation = await mount("s-abbreviation");
    abbreviation.title = "Estimated time of arrival";
    expect(abbreviation.title).toBe("Estimated time of arrival");
    const time = await mount("s-time", { dateTime: "2026-12-15" });
    expect(time.shadowRoot?.querySelector("time")?.getAttribute("datetime")).toBe("2026-12-15");
  });
});

describe("actions", () => {
  it("draws an automatic button as primary and a secondary button as secondary", async () => {
    const automatic = await mount("s-button");
    expect(automatic.dataset.variant).toBe("primary");
    const secondary = await mount("s-button", { variant: "secondary", tone: "critical" });
    expect(secondary.dataset.variant).toBe("secondary");
    expect(secondary.dataset.tone).toBe("critical");
  });

  it("draws an automatic button as secondary in a modal's secondary actions and as primary in its primary action", async () => {
    const cancel = await mountInSlot("s-button", "secondary-actions");
    expect(cancel.dataset.variant).toBe("secondary");
    const submit = await mountInSlot("s-button", "primary-action");
    expect(submit.dataset.variant).toBe("primary");
    const forcedPrimary = await mountInSlot("s-button", "secondary-actions", { variant: "primary" });
    expect(forcedPrimary.dataset.variant).toBe("primary");
  });

  it("does not run a disabled button's click", async () => {
    const button = await mount("s-button", { disabled: true });
    let clicked = false;
    button.addEventListener("click", () => {
      clicked = true;
    });
    button.click();
    expect(clicked).toBe(false);
  });

  it("runs a button command against the element it names", async () => {
    const target = document.createElement("div");
    target.id = "note";
    document.body.append(target);
    const button = await mount("s-button", { command: "--toggle", commandFor: "note" });
    let command = "";
    target.addEventListener("command", (event) => {
      command = String(Reflect.get(event, "command"));
    });
    button.click();
    expect(command).toBe("--toggle");
  });

  it("keeps a link address without leaving the page", async () => {
    const link = await mount("s-link", { href: "https://example.test/order", tone: "neutral" });
    const anchor = link.shadowRoot?.querySelector("a");
    expect(anchor?.getAttribute("href")).toBe("https://example.test/order");
    expect(link.dataset.tone).toBe("neutral");
    anchor?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(document.body.contains(link)).toBe(true);
  });

  it("toggles a press button until pressed is controlled", async () => {
    const button = await mount("s-press-button");
    expect(button.getAttribute("aria-pressed")).toBe("false");
    button.click();
    await button.updateComplete;
    expect(button.getAttribute("aria-pressed")).toBe("true");
    Object.assign(button, { pressed: false });
    await button.updateComplete;
    button.click();
    await button.updateComplete;
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });
});

describe("feedback", () => {
  it("dismisses a banner and hides its body until the buyer expands it", async () => {
    const banner = await mount("s-banner", { tone: "critical", dismissible: true, collapsible: true, heading: "Payment failed" });
    expect(banner.getAttribute("role")).toBe("alert");
    expect(banner.shadowRoot?.querySelector(".body")?.hasAttribute("hidden")).toBe(true);
    const events: string[] = [];
    banner.addEventListener("dismiss", () => events.push("dismiss"));
    banner.addEventListener("afterhide", () => events.push("afterhide"));
    banner.shadowRoot?.querySelector<HTMLButtonElement>(".toggle")?.click();
    await banner.updateComplete;
    expect(banner.shadowRoot?.querySelector(".body")?.hasAttribute("hidden")).toBe(false);
    banner.shadowRoot?.querySelector<HTMLButtonElement>(".dismiss")?.click();
    expect(events).toEqual(["dismiss", "afterhide"]);
    expect(banner.hidden).toBe(true);
  });

  it("places a badge icon after the label and shows a name Polaris does not draw", async () => {
    const badge = await mount("s-badge", { tone: "critical", icon: "check", iconPosition: "end" });
    expect(badge.dataset.tone).toBe("critical");
    expect(badge.hasAttribute("data-icon-end")).toBe(true);
    expect(badge.shadowRoot?.querySelector("svg")).not.toBeNull();
    Object.assign(badge, { icon: "bag" });
    await badge.updateComplete;
    expect(badge.shadowRoot?.querySelector(".fallback")?.textContent).toBe("bag");
  });

  it("labels a spinner and sets a progress value against its max", async () => {
    const spinner = await mount("s-spinner", { size: "large", accessibilityLabel: "Loading delivery options" });
    expect(spinner.dataset.size).toBe("large");
    expect(spinner.getAttribute("aria-label")).toBe("Loading delivery options");
    const progress = await mount("s-progress", { max: 4, value: 1, tone: "critical" });
    const bar = progress.shadowRoot?.querySelector("progress");
    expect(bar?.max).toBe(4);
    expect(bar?.value).toBe(1);
    expect(progress.dataset.tone).toBe("critical");
  });

  it("sizes a skeleton from the content it stands in for", async () => {
    const skeleton = await mount("s-skeleton-paragraph", { content: "Arriving Tuesday" });
    expect(skeleton.shadowRoot?.querySelector(".ghost")?.textContent).toBe("Arriving Tuesday");
  });
});

describe("customer account pages", () => {
  it("shows the heading and subheading, and hides what is not set", async () => {
    const page = await mount("s-page", { heading: "Wishlist" });
    expect(page.shadowRoot?.querySelector(".heading")?.textContent).toBe("Wishlist");
    expect(page.shadowRoot?.querySelector<HTMLElement>(".subheading")?.hidden).toBe(true);
    Object.assign(page, { subheading: "Saved for later", inlineSize: "large" });
    await page.updateComplete;
    expect(page.shadowRoot?.querySelector<HTMLElement>(".subheading")?.hidden).toBe(false);
    expect(hostStyle(page)).toContain("max-inline-size: var(--ext-size-page-large)");
  });

  it("asks the host to close when the action's close control is pressed, and names the dialog by its heading", async () => {
    const action = await mount("s-customer-account-action", { heading: "Report a problem" });
    const onClose = vi.fn();
    document.body.addEventListener(ACCOUNT_ACTION_CLOSE_EVENT, onClose);
    action.shadowRoot?.querySelector<HTMLButtonElement>(".close")?.click();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(action.getAttribute("role")).toBe("dialog");
    expect(action.getAttribute("aria-label")).toBe("Report a problem");
    document.body.removeEventListener(ACCOUNT_ACTION_CLOSE_EVENT, onClose);
  });
});

describe("slots", () => {
  it("gives a button one default slot, inside its control, so its label is drawn there", async () => {
    const button = await mount("s-button", { href: "extension:wishlist/" });
    const slots = button.shadowRoot?.querySelectorAll("slot") ?? [];
    expect(slots).toHaveLength(1);
    expect(slots[0]?.closest(".control")).not.toBeNull();
  });

  it("gives a stack with no body of its own the default slot", async () => {
    const stack = await mount("s-stack");
    expect(stack.shadowRoot?.querySelectorAll("slot")).toHaveLength(1);
  });
});
