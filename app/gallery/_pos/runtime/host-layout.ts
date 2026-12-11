import { findPosTarget, type PosTargetKind } from "@/lib/polish/check-pos/pos-targets";

import type { PosScenario, PosScenarioTarget } from "../scenarios/pos-scenario";

/** The native screen drawn behind the extension. */
export type HostBackdrop = "home-grid" | "detail-screen";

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
}

function readKind(target: PosScenarioTarget): PosTargetKind {
  const found = findPosTarget(target.target);
  if (!found) throw new Error(`${target.target} is not a POS target the preview knows.`);
  return found.kind;
}

/** Which native screen surrounds the extension, from the target it runs on. Home targets sit on the home grid, every other target on a detail screen. */
export function resolveHostLayout(scenario: PosScenario): HostLayout {
  const [entry] = scenario.targets;
  if (!entry) throw new Error(`The scenario ${scenario.name} has no targets.`);
  const entryPlacement = readKind(entry);
  if (entryPlacement === "background") throw new Error(`${entry.target} draws nothing, so the preview has nothing to show for it.`);
  const backdrop: HostBackdrop = entry.target.startsWith("pos.home.") ? "home-grid" : "detail-screen";
  if (entryPlacement === "modal") return { backdrop, entryPlacement, entry, modalTarget: entry, isSheetOpenAtStart: true };
  const modalTarget = scenario.targets.find((target) => readKind(target) === "modal") ?? null;
  return { backdrop, entryPlacement, entry, modalTarget, isSheetOpenAtStart: false };
}
