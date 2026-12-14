// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, inject, it, vi } from "vitest";

import type { FetchStandInSettings, GraphqlFixture } from "../apis/fetch-stand-in";
import type { StandInHostEvents } from "../apis/stand-in-settings";
import { definePosElements } from "../elements/define-pos-elements";
import { createPreviewSession, type PreviewSession } from "../runtime/preview-session";
import { POS_DETAIL_BLOCK_SCENARIO } from "./pos-detail-block-scenario";
import { resolveScenarioRun, type ResolvedScenarioRun } from "./pos-scenario";

// The global setup bundles every template with the real build script, next to the throwaway fixture. These tests run
// the unmodified Block.tsx bundle against the scenario's stand-ins.
const entryBaseUrl = new URL("../pos-detail-block/", inject("posFixtureBundleUrl")).href;
const [BLOCK_TARGET] = POS_DETAIL_BLOCK_SCENARIO.targets;
const REQUEST_TIMEOUT_MS = 10_000;

let session: PreviewSession | undefined;

beforeAll(() => definePosElements());

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  session?.dispose();
  session = undefined;
  document.body.replaceChildren();
});

interface StartOptions {
  /** Answers that replace the state's own, by operation name. */
  fixtures?: Record<string, GraphqlFixture>;
  fetch?: Partial<FetchStandInSettings>;
}

interface Started {
  mount: HTMLElement;
  hostEvents: StandInHostEvents;
  /** What the fetch stand-in answers. A test changes it to change what the next request gets. */
  fixtures: Record<string, GraphqlFixture>;
  fetchSettings: FetchStandInSettings;
  /** The GraphQL operation names the block has sent, in order. */
  readOperations(): string[];
  /** The variables of the operation sent last. */
  readLastVariables(): unknown;
}

function readRequestBody(init: RequestInit | undefined): { query: string; variables: unknown } {
  const body: unknown = JSON.parse(String(init?.body));
  if (typeof body !== "object" || body === null) throw new Error("The request body is not an object");
  return { query: String(Reflect.get(body, "query")), variables: Reflect.get(body, "variables") };
}

async function startBlock(stateKey: string, { fixtures = {}, fetch = {} }: StartOptions = {}): Promise<Started> {
  const hostEvents: StandInHostEvents = { presentModal: vi.fn(), showToast: vi.fn(), closeModal: vi.fn() };
  const resolved = resolveScenarioRun(POS_DETAIL_BLOCK_SCENARIO, stateKey, "ipad");
  // Each test gets its own copy of the fixtures, so a test can change what the next request answers.
  const answers: Record<string, GraphqlFixture> = { ...resolved.fetch.graphql, ...fixtures };
  const fetchSettings: FetchStandInSettings = { ...resolved.fetch, ...fetch, graphql: answers };
  const run: ResolvedScenarioRun = { ...resolved, fetch: fetchSettings };
  session = createPreviewSession({
    scope: window,
    run,
    hostEvents,
    entryBaseUrl,
    loadModule: (url) => import(/* @vite-ignore */ url),
    onRunError: (error) => {
      throw error;
    },
  });
  const fetchSpy = vi.spyOn(window, "fetch");
  const mount = document.createElement("div");
  document.body.append(mount);
  await session.runTarget(BLOCK_TARGET, mount);
  const readCalls = () => fetchSpy.mock.calls.map(([, init]) => readRequestBody(init));
  return {
    mount,
    hostEvents,
    fixtures: answers,
    fetchSettings,
    readOperations: () => readCalls().map((call) => /(?:query|mutation)\s+(\w+)/.exec(call.query)?.[1] ?? ""),
    readLastVariables: () => readCalls().at(-1)?.variables,
  };
}

function readTexts(mount: ParentNode): string[] {
  return [...mount.querySelectorAll("s-text, s-badge")].map((element) => element.textContent?.trim() ?? "");
}

function findButtonByText(mount: ParentNode, label: string): HTMLElement {
  const button = [...mount.querySelectorAll<HTMLElement>("s-button")].find((candidate) => candidate.textContent?.trim() === label);
  if (!button) throw new Error(`No button says ${label}`);
  return button;
}

function readSecondaryAction(mount: ParentNode): HTMLElement | null {
  return mount.querySelector<HTMLElement>(":scope > s-pos-block > s-button[slot=secondary-actions]");
}

function readIcons(mount: ParentNode): string[] {
  return [...mount.querySelectorAll("s-icon")].map((icon) => String(Reflect.get(icon, "type")));
}

function isModalOpen(mount: ParentNode): boolean {
  return mount.querySelector("s-modal")?.hasAttribute("data-open") === true;
}

async function waitForText(mount: ParentNode, text: string): Promise<void> {
  await vi.waitFor(() => expect(readTexts(mount)).toContain(text));
}

async function confirmRedeem(mount: ParentNode): Promise<void> {
  readSecondaryAction(mount)?.click();
  expect(isModalOpen(mount)).toBe(true);
  findButtonByText(mount, "Redeem 500 points").click();
}

describe("the detail block with data", () => {
  it("shows the tier and the points of the customer it sits on, from one query for that customer", async () => {
    const { mount, readOperations, readLastVariables } = await startBlock("data");
    await waitForText(mount, "1,280");

    expect(readTexts(mount)).toEqual(expect.arrayContaining(["Tier", "Gold", "Points", "1,280"]));
    expect(readOperations()).toEqual(["LoyaltyBalance"]);
    expect(readLastVariables()).toEqual({ id: "gid://shopify/Customer/7340102231" });
    expect(mount.querySelector("s-pos-block")).toHaveProperty("heading", "Loyalty");
  });

  it("has one secondary action, Redeem points, that opens the confirm modal and does nothing else", async () => {
    const { mount, readOperations } = await startBlock("data");
    await waitForText(mount, "1,280");

    const action = readSecondaryAction(mount);
    expect(action?.textContent?.trim()).toBe("Redeem points");
    expect(isModalOpen(mount)).toBe(false);
    action?.click();

    expect(isModalOpen(mount)).toBe(true);
    expect(mount.querySelector("s-modal")).toHaveProperty("heading", "Redeem 500 points");
    expect(readOperations()).toEqual(["LoyaltyBalance"]);
  });

  it("closes the modal and sends nothing when staff cancel", async () => {
    const { mount, readOperations } = await startBlock("data");
    await waitForText(mount, "1,280");
    readSecondaryAction(mount)?.click();

    findButtonByText(mount, "Cancel").click();

    expect(isModalOpen(mount)).toBe(false);
    expect(readOperations()).toEqual(["LoyaltyBalance"]);
  });

  it("disables the action and says why when the balance is under the minimum", async () => {
    const { mount } = await startBlock("below-minimum");
    await waitForText(mount, "120");

    expect(readSecondaryAction(mount)).toHaveProperty("disabled", true);
    expect(readTexts(mount)).toContain("Redeeming starts at 500 points");
  });
});

describe("redeeming points", () => {
  it("takes 500 points off the balance guarded by the digest it read, then shows a toast that names the customer", async () => {
    const { mount, hostEvents, readOperations, readLastVariables } = await startBlock("data");
    await waitForText(mount, "1,280");

    await confirmRedeem(mount);

    await waitForText(mount, "780");
    expect(isModalOpen(mount)).toBe(false);
    expect(readOperations()).toEqual(["LoyaltyBalance", "RedeemLoyaltyPoints"]);
    expect(readLastVariables()).toEqual({
      metafields: [
        { ownerId: "gid://shopify/Customer/7340102231", namespace: "loyalty", key: "points", type: "number_integer", value: "780", compareDigest: "digest-1280" },
      ],
    });
    expect(hostEvents.showToast).toHaveBeenCalledWith("500 points redeemed for Jordan Rivera");
  });

  it("shows a Redeeming line and disables the action while the request runs, so a second tap cannot send it twice", async () => {
    const { mount, fetchSettings, readOperations } = await startBlock("data");
    await waitForText(mount, "1,280");
    fetchSettings.delayMs = 300;

    await confirmRedeem(mount);

    await waitForText(mount, "Redeeming 500 points");
    expect(readIcons(mount)).toContain("clock");
    expect(readSecondaryAction(mount)).toHaveProperty("disabled", true);
    await waitForText(mount, "780");
    expect(readTexts(mount)).not.toContain("Redeeming 500 points");
    expect(readOperations().filter((name) => name === "RedeemLoyaltyPoints")).toHaveLength(1);
  });

  it("treats userErrors as a failure: says so, loads the balance again and shows no toast", async () => {
    const { mount, hostEvents, readOperations } = await startBlock("redeem-refused");
    await waitForText(mount, "1,280");

    await confirmRedeem(mount);

    await waitForText(mount, "The points weren’t redeemed. Check the balance, then try again.");
    expect(readOperations()).toEqual(["LoyaltyBalance", "RedeemLoyaltyPoints", "LoyaltyBalance"]);
    expect(readTexts(mount)).toContain("1,280");
    expect(hostEvents.showToast).not.toHaveBeenCalled();
    expect(readSecondaryAction(mount)).toHaveProperty("disabled", false);
  });

  it("does not trust a balance that arrives next to userErrors", async () => {
    const mixed: GraphqlFixture = {
      data: { metafieldsSet: { metafields: [{ value: "780", compareDigest: "digest-780" }], userErrors: [{ field: ["metafields"], message: "Not allowed", code: "INVALID_VALUE" }] } },
    };
    const { mount, hostEvents } = await startBlock("data", { fixtures: { RedeemLoyaltyPoints: mixed } });
    await waitForText(mount, "1,280");

    await confirmRedeem(mount);

    await waitForText(mount, "The points weren’t redeemed. Check the balance, then try again.");
    expect(readTexts(mount)).not.toContain("780");
    expect(hostEvents.showToast).not.toHaveBeenCalled();
  });

  it("treats a GraphQL error on the mutation as a failure too", async () => {
    const { mount, hostEvents } = await startBlock("data", { fixtures: { RedeemLoyaltyPoints: { errors: [{ message: "Access denied for metafieldsSet field." }] } } });
    await waitForText(mount, "1,280");

    await confirmRedeem(mount);

    await waitForText(mount, "The points weren’t redeemed. Check the balance, then try again.");
    expect(hostEvents.showToast).not.toHaveBeenCalled();
  });
});

describe("loading, empty and error", () => {
  it("shows a clock icon and one line while the request is out, and no secondary action", async () => {
    const { mount } = await startBlock("loading");

    await waitForText(mount, "Loading loyalty details");
    expect(readIcons(mount)).toEqual(["clock"]);
    expect(mount.querySelector("s-section")).not.toBeNull();
    expect(readSecondaryAction(mount)).toBeNull();
    expect(mount.querySelector("s-modal")).toBeNull();
  });

  it("names the customer when there are no loyalty points, with an info icon and no action", async () => {
    const { mount } = await startBlock("empty");

    await waitForText(mount, "Jordan Rivera has no loyalty points yet");
    expect(readIcons(mount)).toEqual(["info"]);
    expect(readSecondaryAction(mount)).toBeNull();
  });

  it("shows a critical alert icon, what to do and Try again when GraphQL answers with errors", async () => {
    const { mount } = await startBlock("error");

    await waitForText(mount, "Loyalty details didn’t load. Check the connection, then try again.");
    expect(readIcons(mount)).toEqual(["alert-circle"]);
    expect(mount.querySelector("s-icon")).toHaveProperty("tone", "critical");
    expect(readSecondaryAction(mount)).toBeNull();
    expect(findButtonByText(mount, "Try again")).not.toBeNull();
  });

  it("shows the error when the server answers with status 500", async () => {
    const { mount } = await startBlock("data", { fetch: { failureMessage: "The shop is unavailable" } });

    await waitForText(mount, "Loyalty details didn’t load. Check the connection, then try again.");
  });

  it("shows the error when the device is offline", async () => {
    const { mount } = await startBlock("data", { fetch: { isOffline: true } });

    await waitForText(mount, "Loyalty details didn’t load. Check the connection, then try again.");
  });

  it("shows the error when the balance is not a whole number", async () => {
    const malformed: GraphqlFixture = { data: { customer: { displayName: "Jordan Rivera", points: { value: "lots", compareDigest: "digest" }, tier: null } } };
    const { mount } = await startBlock("data", { fixtures: { LoyaltyBalance: malformed } });

    await waitForText(mount, "Loyalty details didn’t load. Check the connection, then try again.");
  });

  it("loads again when staff tap Try again, and shows the data once the request works", async () => {
    const { mount, fixtures, readOperations } = await startBlock("error");
    await waitForText(mount, "Loyalty details didn’t load. Check the connection, then try again.");
    fixtures.LoyaltyBalance = POS_DETAIL_BLOCK_SCENARIO.graphql.LoyaltyBalance;

    findButtonByText(mount, "Try again").click();

    await waitForText(mount, "1,280");
    expect(readOperations()).toEqual(["LoyaltyBalance", "LoyaltyBalance"]);
  });

  it("gives up on a request that never answers after 10 seconds, and shows the error", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await startBlock("loading");
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS - 1_000);
    expect(readTexts(mount)).toContain("Loading loyalty details");

    await vi.advanceTimersByTimeAsync(1_500);

    expect(readTexts(mount)).toContain("Loyalty details didn’t load. Check the connection, then try again.");
  });
});

describe("the worst case", () => {
  it("shows a long name, a long tier and a nine digit balance as the data gives them", async () => {
    const { mount } = await startBlock("worst-case");
    await waitForText(mount, "123,456,789");

    expect(readTexts(mount)).toContain("Platinum Plus Founding Circle Member");
    expect(mount.querySelector("s-modal")).toHaveProperty("heading", "Redeem 500 points for a reward");
  });
});
