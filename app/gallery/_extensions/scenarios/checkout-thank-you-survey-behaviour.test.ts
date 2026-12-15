// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { defineExtensionElements } from "../elements/define-extension-elements";
import { CHECKOUT_THANK_YOU_SURVEY_SCENARIO } from "./checkout-thank-you-survey-scenario";
import { findButton, readTexts, startTemplate, type StartedTemplate } from "./template-scenario-harness";

const REQUEST_TIMEOUT_MS = 10_000;
const SURVEY_URL = "https://app.example.com/api/survey";
const ORDER_ID = "gid://shopify/Order/5001";

let started: StartedTemplate | undefined;

beforeAll(() => defineExtensionElements());

afterEach(() => {
  started?.session.dispose();
  started = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

async function start(stateKey: string): Promise<StartedTemplate> {
  started = await startTemplate(CHECKOUT_THANK_YOU_SURVEY_SCENARIO, stateKey);
  // The block draws once storage has answered whether this browser already took the survey.
  await vi.waitFor(() => expect(started?.mount.childElementCount).toBeGreaterThan(0));
  return started;
}

/** Preact draws a state change in a microtask. A buyer cannot press the next control before it, so a test waits for it too. */
async function flushRendering(): Promise<void> {
  for (let turn = 0; turn < 5; turn += 1) await Promise.resolve();
}

/** The buyer presses one choice, the way the drawn radio takes the press. */
async function choose(mount: ParentNode, label: string): Promise<void> {
  const choice = [...mount.querySelectorAll("s-choice")].find((candidate) => candidate.textContent?.trim() === label);
  const control = choice?.shadowRoot?.querySelector("input");
  if (!control) throw new Error(`No choice says ${label}`);
  control.click();
  await flushRendering();
}

async function typeComment(mount: ParentNode, text: string): Promise<void> {
  const control = mount.querySelector("s-text-area")?.shadowRoot?.querySelector("textarea");
  if (!control) throw new Error("There is no comment field");
  control.value = text;
  control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
  await flushRendering();
}

function readBanners(mount: ParentNode): { tone: unknown; heading: unknown; text: string }[] {
  return [...mount.querySelectorAll("s-banner")].map((banner) => ({ tone: Reflect.get(banner, "tone"), heading: Reflect.get(banner, "heading") ?? null, text: banner.textContent?.trim() ?? "" }));
}

function readSentBodies(started: StartedTemplate): unknown[] {
  return started.fetchSpy.mock.calls.map(([, init]) => JSON.parse(String(init?.body)));
}

describe("the survey form", () => {
  it("asks one question with three answers and an optional comment, and has one secondary button", async () => {
    const { mount } = await start("form");

    expect(readTexts(mount, "s-heading")).toEqual(["Tell us about your checkout"]);
    expect(Reflect.get(mount.querySelector("s-choice-list") ?? {}, "label")).toBe("How easy was it to place your order?");
    expect([...mount.querySelectorAll("s-choice")].map((choice) => choice.textContent?.trim())).toEqual(["Easy", "Neither easy nor hard", "Hard"]);
    expect(Reflect.get(mount.querySelector("s-text-area") ?? {}, "label")).toBe("Anything we could do better? (optional)");
    const buttons = [...mount.querySelectorAll("s-button")];
    expect(buttons.map((button) => [button.textContent?.trim(), Reflect.get(button, "variant"), Reflect.get(button, "type")])).toEqual([["Send feedback", "secondary", "submit"]]);
  });

  it("puts an error on the question, and sends nothing, when the buyer sends without an answer", async () => {
    const { mount, fetchSpy } = await start("form");

    findButton(mount, "Send feedback").click();

    await vi.waitFor(() => expect(Reflect.get(mount.querySelector("s-choice-list") ?? {}, "error")).toBe("Choose an answer, then send your feedback"));
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(readBanners(mount)).toEqual([]);
  });

  it("takes the error off the question once the buyer chooses", async () => {
    const { mount } = await start("form");
    findButton(mount, "Send feedback").click();
    await vi.waitFor(() => expect(Reflect.get(mount.querySelector("s-choice-list") ?? {}, "error")).toBeTruthy());

    await choose(mount, "Hard");

    await vi.waitFor(() => expect(Reflect.get(mount.querySelector("s-choice-list") ?? {}, "error")).toBeFalsy());
  });
});

describe("sending the answer", () => {
  it("posts the order id, the answer and the trimmed comment to the app's server with the session token, then confirms", async () => {
    const instance = await start("form");
    const { mount, fetchSpy } = instance;
    await choose(mount, "Neither easy nor hard");
    await typeComment(mount, "  The address step took a while  ");

    findButton(mount, "Send feedback").click();

    await vi.waitFor(() => expect(readBanners(mount)).toEqual([{ tone: "success", heading: "Thanks for the feedback", text: "We’ve got your answer" }]));
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0] ?? [];
    expect(url).toBe(SURVEY_URL);
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({ Authorization: "Bearer preview-session-token" });
    expect(readSentBodies(instance)).toEqual([{ orderId: ORDER_ID, rating: "neutral", comment: "The address step took a while" }]);
    expect(mount.querySelector("s-form")).toBeNull();
  });

  it("remembers the answer in storage so the same browser is not asked again", async () => {
    const { mount } = await start("form");
    await choose(mount, "Easy");

    findButton(mount, "Send feedback").click();

    await vi.waitFor(() => expect(readBanners(mount)).toHaveLength(1));
    const shopify: unknown = Reflect.get(window, "shopify");
    const storage: unknown = shopify && typeof shopify === "object" ? Reflect.get(shopify, "storage") : undefined;
    expect(storage && typeof storage === "object" ? await Reflect.get(storage, "read").call(storage, `survey-answered-${ORDER_ID}`) : undefined).toBe(true);
  });

  it("sends once when the button is pressed twice in a row", async () => {
    const { mount, fetchSpy } = await start("sending");
    await choose(mount, "Easy");
    const button = findButton(mount, "Send feedback");

    button.click();
    button.click();

    await vi.waitFor(() => expect(readBanners(mount)).toHaveLength(1), { timeout: 5_000 });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("shows the button loading while the answer is on its way", async () => {
    const { mount } = await start("sending");
    await choose(mount, "Easy");

    findButton(mount, "Send feedback").click();

    await vi.waitFor(() => expect(Reflect.get(mount.querySelector("s-button") ?? {}, "loading")).toBe(true));
  });

  it("says the feedback was not saved when the server answers with a failure, and lets the buyer send again", async () => {
    const { mount, fetchSpy } = await start("server-error");
    await choose(mount, "Hard");

    findButton(mount, "Send feedback").click();

    await vi.waitFor(() => expect(readBanners(mount)).toEqual([{ tone: "critical", heading: null, text: "We couldn’t save your feedback. Try again in a moment." }]));
    expect(mount.textContent).not.toContain("Busy");
    expect(Reflect.get(mount.querySelector("s-button") ?? {}, "loading")).toBe(false);
    findButton(mount, "Send feedback").click();
    await vi.waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(2));
  });

  it("says sending did not finish, and that sending again is safe, when the connection fails", async () => {
    const { mount } = await start("offline");
    await choose(mount, "Easy");

    findButton(mount, "Send feedback").click();

    await vi.waitFor(() =>
      expect(readBanners(mount)).toEqual([{ tone: "warning", heading: null, text: "Sending didn’t finish, so we can’t say whether your feedback arrived. Sending it again is safe." }]),
    );
    expect(mount.textContent).not.toMatch(/not sent|wasn’t sent|didn’t send/);
  });

  it("says sending did not finish when the server answers after the 10 second timeout", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await start("send-late");
    await choose(mount, "Easy");
    findButton(mount, "Send feedback").click();

    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 100);

    expect(readBanners(mount).map((banner) => banner.tone)).toEqual(["warning"]);
    expect(Reflect.get(mount.querySelector("s-button") ?? {}, "loading")).toBe(false);
  });
});

describe("when there is nothing to ask", () => {
  it("draws nothing when this browser already answered for the order", async () => {
    started = await startTemplate(CHECKOUT_THANK_YOU_SURVEY_SCENARIO, "already-answered");
    await vi.waitFor(() => expect(started?.mount.childElementCount).toBe(0));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(started.mount.childElementCount).toBe(0);
  });
});
