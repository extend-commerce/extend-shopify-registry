export interface Rectangle {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface Dimensions {
  readonly width: number;
  readonly height: number;
}

export type Placement =
  | { readonly side: "below"; readonly left: number; readonly top: number }
  | { readonly side: "above"; readonly left: number; readonly bottom: number };

export interface PlacementOptions {
  readonly alignment: "start" | "center";
  /** The side to use when both fit. A menu prefers below the trigger and a tooltip above it. */
  readonly prefer: "below" | "above";
}

function clampLeft(left: number, panelWidth: number, viewportWidth: number): number {
  return Math.max(0, Math.min(left, viewportWidth - panelWidth));
}

/**
 * Where a fixed-position panel goes beside its trigger: on the preferred side when it fits, otherwise on the side
 * with more room, and never past the left or right edge of the viewport. `bottom` is measured from the bottom edge of the viewport.
 */
export function placeBesideTrigger(trigger: Rectangle, panel: Dimensions, viewport: Dimensions, options: PlacementOptions): Placement {
  const anchorLeft = options.alignment === "center" ? trigger.left + trigger.width / 2 - panel.width / 2 : trigger.left;
  const left = clampLeft(anchorLeft, panel.width, viewport.width);
  const triggerBottom = trigger.top + trigger.height;
  const roomBelow = viewport.height - triggerBottom;
  const roomAbove = trigger.top;
  const isBelowBetter = options.prefer === "below" ? panel.height <= roomBelow || roomBelow >= roomAbove : panel.height > roomAbove && roomBelow > roomAbove;
  if (isBelowBetter) return { side: "below", left, top: triggerBottom };
  return { side: "above", left, bottom: viewport.height - trigger.top };
}
