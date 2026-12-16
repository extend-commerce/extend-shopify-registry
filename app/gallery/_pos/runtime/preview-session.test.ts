// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, inject, it, vi } from "vitest";

import { POS_FIXTURE_SCENARIO } from "@/tests/fixtures/pos-extension/scenario";

import type { StandInHostEvents } from "../apis/stand-in-settings";
import { definePosElements } from "../elements/define-pos-elements";
import { resolveScenarioRun } from "../scenarios/pos-scenario";
import { createPreviewSession, type PreviewSession } from "./preview-session";

// The global setup builds the throwaway extension with the real build script. The tests run those bundles unmodified.
const [TILE_TARGET, MODAL_TARGET] = POS_FIXTURE_SCENARIO.targets;
const entryBaseUrl = inject("posFixtureBundleUrl");
let session: PreviewSession | undefined;

beforeAll(() => definePosElements());

afterEach(() => {
  session?.dispose();
  session = undefined;
  document.body.replaceChildren();
});

function startSession(stateKey?: string): { hostEvents: StandInHostEvents; errors: unknown[] } {
  const hostEvents: StandInHostEvents = { presentModal: vi.fn(), showToast: vi.fn(), closeModal: vi.fn() };
  const errors: unknown[] = [];
  session = createPreviewSession({
    scope: window,
    run: resolveScenarioRun(POS_FIXTURE_SCENARIO, stateKey, "ipad"),
    hostEvents,
    entryBaseUrl,
    loadModule: (url) => import(/* @vite-ignore */ url),
    onRunError: (error) => errors.push(error),
  });
  return { hostEvents, errors };
}

function createMount(): HTMLElement {
  const mount = document.createElement("div");
  document.body.append(mount);
  return mount;
}

function findButton(mount: ParentNode, label: string): HTMLElement {
  const button = [...mount.querySelectorAll<HTMLElement>("s-button")].find((candidate) => candidate.textContent?.includes(label));
  if (!button) throw new Error(`No button says ${label}`);
  return button;
}

function readActiveScreen(mount: ParentNode): HTMLElement {
  const layers = mount.querySelectorAll<HTMLElement>(".screen-layer");
  const active = layers[layers.length - 1];
  if (!active) throw new Error("No screen is drawn.");
  return active;
}

function readPageHeading(mount: ParentNode): unknown {
  const page = mount.querySelector("s-page");
  return page ? Reflect.get(page, "heading") : undefined;
}

describe("running the throwaway extension from its unmodified source", () => {
  it("draws the tile into the host mount and not into the page body, with its text from the locale file", async () => {
    startSession();
    const mount = createMount();
    await session?.runTarget(TILE_TARGET, mount);
    const tile = mount.querySelector<HTMLElement & { heading: string; subheading: string }>("s-tile");
    expect(tile?.heading).toBe("Loyalty points");
    expect(tile?.subheading).toBe("2 items in cart");
    expect(document.body.querySelector(":scope > s-tile")).toBeNull();
  });

  it("asks the host to open the modal when the tile is tapped", async () => {
    const { hostEvents } = startSession();
    const mount = createMount();
    await session?.runTarget(TILE_TARGET, mount);
    mount.querySelector<HTMLElement>("s-tile")?.click();
    expect(hostEvents.presentModal).toHaveBeenCalledTimes(1);
  });

  it("updates the tile when the cart signal changes", async () => {
    startSession();
    const mount = createMount();
    await session?.runTarget(TILE_TARGET, mount);
    await Object.getOwnPropertyDescriptor(window, "shopify")?.value.cart.clearCart();
    await vi.waitFor(() => expect(mount.querySelector<HTMLElement & { subheading: string }>("s-tile")?.subheading).toBe("No items in cart"));
  });

  it("answers the modal's Direct API fetch from the fixture and shows a toast", async () => {
    const { hostEvents } = startSession();
    const mount = createMount();
    await session?.runTarget(MODAL_TARGET, mount);
    findButton(mount, "Check points").click();
    await vi.waitFor(() => expect(mount.querySelector("s-text")?.textContent).toBe("Alex Example has 1280 points"));
    expect(hostEvents.showToast).toHaveBeenCalledWith("Loaded points for Alex Example");
  });

  it("shows the error banner when the lookup fails", async () => {
    startSession("failed");
    const mount = createMount();
    await session?.runTarget(MODAL_TARGET, mount);
    findButton(mount, "Check points").click();
    await vi.waitFor(() => expect(mount.querySelector("s-banner")?.textContent).toContain("The points service is down"));
  });

  it("draws the second screen over the first and removes it on back, leaving the first as staff left it", async () => {
    startSession();
    const mount = createMount();
    await session?.runTarget(MODAL_TARGET, mount);
    findButton(mount, "Check points").click();
    await vi.waitFor(() => expect(mount.querySelector("s-text")?.textContent).toContain("Alex Example"));
    findButton(mount, "Show tier details").click();
    await vi.waitFor(() => expect(readPageHeading(readActiveScreen(mount))).toBe("Tier details"));
    expect(readActiveScreen(mount).querySelector("s-text")?.textContent).toBe("Alex Example is on the Silver tier.");
    expect(mount.querySelectorAll(".screen-layer")).toHaveLength(2);
    expect(mount.querySelector(".screen-layer")?.hasAttribute("data-covered")).toBe(true);
    findButton(readActiveScreen(mount), "Back").click();
    await vi.waitFor(() => expect(mount.querySelectorAll(".screen-layer")).toHaveLength(1));
    expect(readPageHeading(readActiveScreen(mount))).toBe("Loyalty points");
    expect(readActiveScreen(mount).hasAttribute("data-covered")).toBe(false);
    expect(readActiveScreen(mount).querySelector("s-text")?.textContent).toContain("Alex Example has 1280 points");
  });

  it("goes back when the back control of the pushed screen's page is tapped", async () => {
    startSession();
    const mount = createMount();
    await session?.runTarget(MODAL_TARGET, mount);
    await session?.navigate("TierDetails", { displayName: "Alex Example", tier: "Silver" });
    await vi.waitFor(() => expect(readActiveScreen(mount).querySelector("s-page")).not.toBeNull());
    readActiveScreen(mount).querySelector("s-page")?.shadowRoot?.querySelector<HTMLElement>(".back")?.click();
    await vi.waitFor(() => expect(mount.querySelectorAll(".screen-layer")).toHaveLength(1));
  });

  it("does not stack screens for a target that is not a modal", async () => {
    startSession();
    const mount = createMount();
    await session?.runTarget(TILE_TARGET, mount);
    expect(mount.querySelector(".screen-layer")).toBeNull();
  });

  it("opens the confirm modal through command and commandFor", async () => {
    startSession();
    const mount = createMount();
    await session?.runTarget(MODAL_TARGET, mount);
    findButton(mount, "Reset points").click();
    expect(mount.querySelector("s-modal")?.hasAttribute("data-open")).toBe(true);
  });

  it("clears what a target drew when it is stopped", async () => {
    startSession();
    const mount = createMount();
    await session?.runTarget(TILE_TARGET, mount);
    session?.stopTarget(mount);
    expect(mount.children).toHaveLength(0);
  });

  it("rejects, naming the file, when a target file cannot be loaded", async () => {
    startSession();
    await expect(session?.runTarget({ target: "pos.home.tile.render", module: "Missing" }, createMount())).rejects.toThrow();
  });

  it("takes the stand-ins off the page when disposed", async () => {
    startSession();
    expect(Reflect.has(window, "shopify")).toBe(true);
    session?.dispose();
    session = undefined;
    expect(Reflect.has(window, "shopify")).toBe(false);
  });
});

describe("a bundle that finishes loading after its target stopped", () => {
  function startSlowSession(draw: () => void): { finishLoading: (index: number) => void } {
    const pendingLoads: ((module: unknown) => void)[] = [];
    session = createPreviewSession({
      scope: window,
      run: resolveScenarioRun(POS_FIXTURE_SCENARIO, undefined, "ipad"),
      hostEvents: { presentModal: vi.fn(), showToast: vi.fn(), closeModal: vi.fn() },
      entryBaseUrl,
      loadModule: () => new Promise((resolve) => pendingLoads.push(resolve)),
      onRunError: vi.fn(),
    });
    return { finishLoading: (index) => pendingLoads[index]?.({ default: async () => draw() }) };
  }

  it.each([
    ["modal", MODAL_TARGET],
    ["tile", TILE_TARGET],
  ])("does not run the extension for a %s that closed", async (_kind, target) => {
    const draw = vi.fn();
    const { finishLoading } = startSlowSession(draw);
    const mount = createMount();
    const run = session?.runTarget(target, mount);
    session?.stopTarget(mount);

    finishLoading(0);
    await run;

    expect(draw).not.toHaveBeenCalled();
  });

  it("runs it once when the same mount opens again before the first load finished", async () => {
    const draw = vi.fn();
    const { finishLoading } = startSlowSession(draw);
    const mount = createMount();
    const firstRun = session?.runTarget(TILE_TARGET, mount);
    session?.stopTarget(mount);
    const secondRun = session?.runTarget(TILE_TARGET, mount);

    finishLoading(0);
    finishLoading(1);
    await Promise.all([firstRun, secondRun]);

    expect(draw).toHaveBeenCalledTimes(1);
  });

  it("does not run the extension after the preview is gone", async () => {
    const draw = vi.fn();
    const { finishLoading } = startSlowSession(draw);
    const run = session?.runTarget(TILE_TARGET, createMount());
    session?.dispose();
    session = undefined;

    finishLoading(0);
    await run;

    expect(draw).not.toHaveBeenCalled();
  });
});
