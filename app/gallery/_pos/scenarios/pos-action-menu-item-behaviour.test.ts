// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, inject, it, vi } from "vitest";

import { createMetafieldServer, type MetafieldServer } from "@/tests/fixtures/metafield-server";

import type { StandInHostEvents } from "../apis/stand-in-settings";
import { definePosElements } from "../elements/define-pos-elements";
import { createPreviewSession, type PreviewSession } from "../runtime/preview-session";
import { POS_ACTION_MENU_ITEM_SCENARIO } from "./pos-action-menu-item-scenario";
import { resolveScenarioRun } from "./pos-scenario";

// The global setup bundles every template with the real build script. These tests run the unmodified ActionModal.tsx
// bundle against a shop that checks, as Shopify does, that a save is based on the latest tier.
const entryBaseUrl = new URL("../pos-action-menu-item/", inject("posFixtureBundleUrl")).href;
const [, MODAL_TARGET] = POS_ACTION_MENU_ITEM_SCENARIO.targets;
let session: PreviewSession | undefined;

beforeAll(() => definePosElements());

afterEach(() => {
  session?.dispose();
  session = undefined;
  document.body.replaceChildren();
});

async function startModal(tier: string | null): Promise<{ mount: HTMLElement; hostEvents: StandInHostEvents; server: MetafieldServer }> {
  const server = createMetafieldServer({ loadQuery: "LoyaltyTier", saveMutation: "SetLoyaltyTier", customerName: "Jordan Rivera", value: tier });
  const hostEvents: StandInHostEvents = { presentModal: vi.fn(), showToast: vi.fn(), closeModal: vi.fn() };
  const resolved = resolveScenarioRun(POS_ACTION_MENU_ITEM_SCENARIO, "ready", "ipad");
  session = createPreviewSession({
    scope: window,
    run: { ...resolved, fetch: { graphql: {}, server: server.answer } },
    hostEvents,
    entryBaseUrl,
    loadModule: (url) => import(/* @vite-ignore */ url),
    onRunError: (error) => {
      throw error;
    },
  });
  const mount = document.createElement("div");
  document.body.append(mount);
  await session.runTarget(MODAL_TARGET, mount);
  await vi.waitFor(() => expect(mount.querySelector("s-choice")).not.toBeNull());
  return { mount, hostEvents, server };
}

function readSaveButton(mount: ParentNode): HTMLElement {
  const button = mount.querySelector<HTMLElement>("s-button[slot=secondary-actions]");
  if (!button) throw new Error("No Save button");
  return button;
}

async function saveTier(mount: ParentNode, label: string): Promise<void> {
  [...mount.querySelectorAll<HTMLElement>("s-choice")].find((choice) => choice.textContent?.trim() === label)?.click();
  await vi.waitFor(() => expect(readSaveButton(mount)).toHaveProperty("disabled", false));
  readSaveButton(mount).click();
}

function readBannerHeading(mount: ParentNode): unknown {
  const banner = mount.querySelector("s-banner");
  return banner ? Reflect.get(banner, "heading") : undefined;
}

describe("saving a loyalty tier", () => {
  it.each([
    ["a customer with a tier", "silver"],
    ["a customer with none yet", null],
  ])("saves for %s and closes", async (_label, tier) => {
    const { mount, hostEvents, server } = await startModal(tier);

    await saveTier(mount, "Gold");

    await vi.waitFor(() => expect(hostEvents.closeModal).toHaveBeenCalled());
    expect(server.readValue()).toBe("gold");
  });

  it("does not replace a tier that changed after the screen opened: shows the new one, then saves when staff save again", async () => {
    const { mount, hostEvents, server } = await startModal("silver");
    server.changeElsewhere("platinum");

    await saveTier(mount, "Gold");

    await vi.waitFor(() => expect(readBannerHeading(mount)).toBe("The tier changed after you opened this screen"));
    expect(server.readValue()).toBe("platinum");
    expect(mount.textContent).toContain("Jordan Rivera is on the Platinum tier");
    expect(hostEvents.closeModal).not.toHaveBeenCalled();

    await saveTier(mount, "Gold");
    await vi.waitFor(() => expect(hostEvents.closeModal).toHaveBeenCalled());
    expect(server.readValue()).toBe("gold");
  });

  it("turns Save off when the tier that landed late is the one staff chose", async () => {
    const { mount, server } = await startModal("silver");
    server.changeElsewhere("gold");

    await saveTier(mount, "Gold");

    await vi.waitFor(() => expect(mount.textContent).toContain("Jordan Rivera is on the Gold tier"));
    expect(readSaveButton(mount)).toHaveProperty("disabled", true);
  });
});
