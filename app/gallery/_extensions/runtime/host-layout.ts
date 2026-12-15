import type { ExtensionScenario, ExtensionScenarioTarget } from "../scenarios/extension-scenario";

/** The stand-in pages the preview draws. A target belongs to exactly one. */
export type HostKind = "checkout" | "thank-you" | "order-status" | "order-list" | "profile" | "full-page";

/** Where in its page a target's file draws. */
export type EntryPlacement = "block" | "menu-item" | "page" | "modal";

export interface ExtensionHostLayout {
  kind: HostKind;
  entry: ExtensionScenarioTarget;
  entryPlacement: EntryPlacement;
  /** The order action's modal. It opens when the customer presses the menu item. */
  modalTarget: ExtensionScenarioTarget | undefined;
}

interface TargetPlace {
  kind: HostKind;
  placement: EntryPlacement;
}

const TARGET_PLACES: Readonly<Record<string, TargetPlace>> = {
  "purchase.checkout.block.render": { kind: "checkout", placement: "block" },
  "purchase.thank-you.block.render": { kind: "thank-you", placement: "block" },
  "customer-account.order-status.block.render": { kind: "order-status", placement: "block" },
  "customer-account.order-index.block.render": { kind: "order-list", placement: "block" },
  "customer-account.order.action.menu-item.render": { kind: "order-list", placement: "menu-item" },
  "customer-account.order.action.render": { kind: "order-list", placement: "modal" },
  "customer-account.profile.block.render": { kind: "profile", placement: "block" },
  "customer-account.page.render": { kind: "full-page", placement: "page" },
  "customer-account.order.page.render": { kind: "full-page", placement: "page" },
};

const ACTION_TARGET = "customer-account.order.action.render";

function readPlace(target: ExtensionScenarioTarget): TargetPlace {
  const place = TARGET_PLACES[target.target];
  if (!place) throw new Error(`The preview has no page for the target ${target.target}. Add it to TARGET_PLACES in host-layout.ts and draw its page.`);
  return place;
}

/** Decides which stand-in page a scenario runs on and where each of its target files draws. Throws for a target the preview has no page for. */
export function resolveHostLayout(scenario: ExtensionScenario): ExtensionHostLayout {
  const [entry] = scenario.targets;
  if (!entry) throw new Error(`The scenario ${scenario.name} has no targets.`);
  const { kind, placement } = readPlace(entry);
  const modalTarget = scenario.targets.find((candidate) => candidate.target === ACTION_TARGET);
  if (modalTarget) readPlace(modalTarget);
  if (placement === "menu-item" && !modalTarget) throw new Error(`The scenario ${scenario.name} has an order action menu item and no ${ACTION_TARGET} target to open.`);
  return { kind, entry, entryPlacement: placement, modalTarget };
}

/** Whether the modal is open as the page loads: an action scenario with no menu item, or a state that asks for it. */
export function isModalOpenAtStart(layout: ExtensionHostLayout, isRequestedByState: boolean): boolean {
  return layout.modalTarget !== undefined && (layout.entryPlacement === "modal" || isRequestedByState);
}

/** Where the bundled target files of a scenario are served, ending in a slash. The build script writes one folder per surface. */
export function readBundleUrl(layout: ExtensionHostLayout, scenarioName: string): string {
  const surface = layout.kind === "checkout" || layout.kind === "thank-you" ? "checkout" : "customer-account";
  return `/gallery-${surface}/${scenarioName}/`;
}
