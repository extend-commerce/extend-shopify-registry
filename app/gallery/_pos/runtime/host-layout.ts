import { findPosTarget, type PosTargetKind } from "@/lib/polish/check-pos/pos-targets";

import type { PosScenario, PosScenarioTarget } from "../scenarios/pos-scenario";

/** The native screen drawn behind the extension. The post-purchase screen fills the display. A detail screen is a card over the dimmed app. */
export type HostBackdrop = "home-grid" | "detail-screen" | "post-purchase-screen";

/** Which detail screen. A cart line and an order are drawn, not the generic customer card. */
export type DetailKind = "generic" | "cart-line" | "order";

export type EntryPlacement = Exclude<PosTargetKind, "background">;

export interface HostLayout {
  backdrop: HostBackdrop;
  /** Where the first target file draws: in a home tile, a menu item row, a block, or the modal sheet. */
  entryPlacement: EntryPlacement;
  entry: PosScenarioTarget;
  /** The modal sheet's target file, or null when the scenario has no modal. */
  modalTarget: PosScenarioTarget | null;
  /** A scenario whose entry is a modal shows its sheet at once. */
  isSheetOpenAtStart: boolean;
  detailKind: DetailKind;
}

function readKind(target: PosScenarioTarget): PosTargetKind {
  const found = findPosTarget(target.target);
  if (!found) throw new Error(`${target.target} is not a POS target the preview knows.`);
  return found.kind;
}

function resolveBackdrop(target: string): HostBackdrop {
  if (target.startsWith("pos.home.")) return "home-grid";
  if (target.startsWith("pos.purchase.post.")) return "post-purchase-screen";
  return "detail-screen";
}

function resolveDetailKind(target: string): DetailKind {
  if (target.startsWith("pos.cart.line-item-details.")) return "cart-line";
  if (target.startsWith("pos.order-details.")) return "order";
  return "generic";
}

/** Which native screen surrounds the extension, from the target it runs on. Home targets sit on the home grid, post-purchase targets on the post-purchase screen, every other target on a detail screen. */
export function resolveHostLayout(scenario: PosScenario): HostLayout {
  const [entry] = scenario.targets;
  if (!entry) throw new Error(`The scenario ${scenario.name} has no targets.`);
  const entryPlacement = readKind(entry);
  if (entryPlacement === "background") throw new Error(`${entry.target} draws nothing, so the preview has nothing to show for it.`);
  const backdrop = resolveBackdrop(entry.target);
  const detailKind = resolveDetailKind(entry.target);
  if (entryPlacement === "modal") return { backdrop, entryPlacement, entry, modalTarget: entry, isSheetOpenAtStart: true, detailKind };
  const modalTarget = scenario.targets.find((target) => readKind(target) === "modal") ?? null;
  return { backdrop, entryPlacement, entry, modalTarget, isSheetOpenAtStart: false, detailKind };
}
