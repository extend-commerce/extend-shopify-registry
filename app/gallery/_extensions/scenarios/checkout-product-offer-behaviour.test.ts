// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { defineExtensionElements } from "../elements/define-extension-elements";
import { CHECKOUT_PRODUCT_OFFER_SCENARIO } from "./checkout-product-offer-scenario";
import { findButton, readTexts, startTemplate, type StartedTemplate } from "./template-scenario-harness";

const REQUEST_TIMEOUT_MS = 10_000;
const WRAP_ID = "gid://shopify/ProductVariant/1004";
const POUR_OVER_ID = "gid://shopify/ProductVariant/1005";

let started: StartedTemplate | undefined;

beforeAll(() => defineExtensionElements());

afterEach(() => {
  started?.session.dispose();
  started = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

async function start(stateKey: string, change?: Parameters<typeof startTemplate>[2]): Promise<StartedTemplate> {
  started = await startTemplate(CHECKOUT_PRODUCT_OFFER_SCENARIO, stateKey, change);
  return started;
}

async function waitForOffers(mount: ParentNode): Promise<void> {
  await vi.waitFor(() => expect(mount.querySelector("s-skeleton-paragraph")).toBeNull());
}

function readBanners(mount: ParentNode): { tone: unknown; text: string }[] {
  return [...mount.querySelectorAll("s-banner")].map((banner) => ({ tone: Reflect.get(banner, "tone"), text: banner.textContent?.trim() ?? "" }));
}

describe("the offer with two products to show", () => {
  it("shows both products with their price next to an Add button, and the heading from the locale file", async () => {
    const { mount } = await start("offers");
    await vi.waitFor(() => expect(readTexts(mount)).toContain("Beeswax wrap, large"));

    expect(readTexts(mount)).toEqual(["You might also like", "Beeswax wrap, large", "Honey, $14.00", "Stoneware pour-over set", "$64.00"]);
    expect([...mount.querySelectorAll("s-button")].map((button) => button.textContent?.trim())).toEqual(["Add", "Add"]);
  });

  it("sends one query for the two variants, with the buyer's country so the price is in their currency", async () => {
    const { mount, querySpy } = await start("offers");
    await waitForOffers(mount);

    expect(querySpy).toHaveBeenCalledTimes(1);
    expect(querySpy.mock.calls[0]?.[1]).toEqual({ variables: { ids: [WRAP_ID, POUR_OVER_ID], country: "US" } });
  });

  it("gives each Add button the name of its product for a screen reader", async () => {
    const { mount } = await start("offers");
    await waitForOffers(mount);

    const labels = [...mount.querySelectorAll("s-button")].map((button) => Reflect.get(button, "accessibilityLabel"));
    expect(labels).toEqual(["Add Beeswax wrap, large to your order", "Add Stoneware pour-over set to your order"]);
  });

  it("uses a secondary button, because the primary style belongs to Pay and Continue", async () => {
    const { mount } = await start("offers");
    await waitForOffers(mount);

    expect([...mount.querySelectorAll("s-button")].map((button) => Reflect.get(button, "variant"))).toEqual(["secondary", "secondary"]);
  });

  it("puts the merchant's own heading above the offers when the setting has one", async () => {
    const { mount } = await start("worst-case");
    await vi.waitFor(() => expect(readTexts(mount)).toContain("Customers who bought these also added one of them to their order"));
  });

  it("leaves out a product that is already in the cart", async () => {
    const { mount } = await start("one-in-cart");
    await waitForOffers(mount);

    expect(readTexts(mount)).toEqual(["You might also like", "Stoneware pour-over set", "$64.00"]);
  });
});

describe("when there is nothing to show", () => {
  it("shows a skeleton while the products load", async () => {
    const { mount } = await start("loading");

    expect(mount.querySelectorAll("s-skeleton-paragraph").length).toBeGreaterThan(0);
    expect(mount.querySelector("s-button")).toBeNull();
  });

  it("draws nothing when the products are sold out or not published, so no empty card is left", async () => {
    const { mount } = await start("nothing-to-offer");
    await waitForOffers(mount);

    expect(mount.childElementCount).toBe(0);
  });

  it("draws nothing when the Storefront API refuses the query, and leaves checkout as it was", async () => {
    const { mount } = await start("load-fails");
    await vi.waitFor(() => expect(mount.querySelector("s-skeleton-paragraph")).toBeNull());

    expect(mount.childElementCount).toBe(0);
  });

  it("draws nothing when the products take longer than the 10 second timeout", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await start("loading");
    expect(mount.querySelector("s-skeleton-paragraph")).not.toBeNull();

    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 100);

    expect(mount.childElementCount).toBe(0);
  });

  it("draws nothing, and has no Add button, when the instructions say the buyer cannot add lines", async () => {
    const { mount } = await start("not-allowed");
    await waitForOffers(mount);

    expect(mount.querySelector("s-button")).toBeNull();
    expect(mount.childElementCount).toBe(0);
  });

  it("asks for nothing and draws nothing when the merchant has picked no product", async () => {
    const { mount, querySpy } = await start("offers", (run) => {
      run.standIn.settings = {};
    });

    expect(mount.childElementCount).toBe(0);
    expect(querySpy).not.toHaveBeenCalled();
  });
});

describe("adding a product", () => {
  it("puts the line in the cart, takes the offer away and shows no success banner", async () => {
    const { mount, session } = await start("offers");
    await waitForOffers(mount);
    const titles: string[][] = [];
    session.watchSummary((view) => titles.push(view.lines.map((line) => line.title)));

    findButton(mount, "Add").click();

    await vi.waitFor(() => expect(readTexts(mount)).not.toContain("Beeswax wrap, large"));
    expect(titles.at(-1)).toContain("Beeswax wrap, large");
    expect(readTexts(mount)).toContain("Stoneware pour-over set");
    expect(readBanners(mount)).toEqual([]);
  });

  it("shows the button loading while the add is running", async () => {
    const { mount } = await start("adding");
    await waitForOffers(mount);

    findButton(mount, "Add").click();

    await vi.waitFor(() => expect(Reflect.get(mount.querySelector("s-button") ?? {}, "loading")).toBe(true));
  });

  it("tells the buyer what to do when the cart refuses the change, never with Shopify's message, and puts the button back", async () => {
    const { mount } = await start("add-fails");
    await waitForOffers(mount);

    findButton(mount, "Add").click();

    await vi.waitFor(() => expect(readBanners(mount)).toEqual([{ tone: "critical", text: "We couldn’t add Beeswax wrap, large. Try again, or continue without it." }]));
    expect(mount.textContent).not.toContain("Inventory check failed");
    expect(Reflect.get(mount.querySelector("s-button") ?? {}, "loading")).toBe(false);
    expect(readTexts(mount)).toContain("Beeswax wrap, large");
  });

  it("says it cannot tell whether the add went through when the answer is later than 10 seconds, and the late add still lands", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await start("add-late");
    await waitForOffers(mount);
    findButton(mount, "Add").click();

    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 100);
    expect(readBanners(mount)).toEqual([
      { tone: "warning", text: "Adding Beeswax wrap, large is taking too long, so we can’t say whether it was added. Check your order summary before you pay." },
    ]);

    await vi.advanceTimersByTimeAsync(1_500);
    expect(readTexts(mount)).not.toContain("Beeswax wrap, large");
  });

  it("keeps a press on the other offer while the first is adding, so neither is lost", async () => {
    const { mount, session } = await start("adding");
    await waitForOffers(mount);
    const titles: string[][] = [];
    session.watchSummary((view) => titles.push(view.lines.map((line) => line.title)));
    const [first, second] = [...mount.querySelectorAll<HTMLElement>("s-button")];

    first?.click();
    second?.click();

    await vi.waitFor(() => expect(titles.at(-1)).toEqual(expect.arrayContaining(["Beeswax wrap, large", "Stoneware pour-over set"])), { timeout: 5_000 });
    expect(readTexts(mount)).toEqual([]);
  });

  it("adds the product once when the button is pressed again while the add is running", async () => {
    const { mount, session } = await start("adding");
    await waitForOffers(mount);
    const quantities: number[][] = [];
    session.watchSummary((view) => quantities.push(view.lines.map((line) => line.quantity)));
    const wrapButton = findButton(mount, "Add");

    wrapButton.click();
    wrapButton.click();

    await vi.waitFor(() => expect(readTexts(mount)).not.toContain("Beeswax wrap, large"), { timeout: 5_000 });
    expect(quantities.at(-1)).toEqual([1, 2, 1, 1]);
  });
});
