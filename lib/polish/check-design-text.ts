import { checkDesign, type CheckDesignInput } from "./check-design/check-design";
import { renderDesignFlags } from "./check-design/render-design-flags";
import { describeMissingForSurface, type Surface } from "./surface";

export function checkDesignText({ surface = "admin", ...input }: CheckDesignInput & { surface?: Surface }): string {
  if (surface !== "admin") return describeMissingForSurface("design checks", surface);
  return renderDesignFlags(checkDesign(input));
}
