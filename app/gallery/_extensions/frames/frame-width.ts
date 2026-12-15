import { EXTENSION_LOOK_TOKENS, type ExtensionLookTokenName } from "../look/extension-look-tokens";
import type { HostWidth } from "../runtime/page-parts";

export const HOST_WIDTHS: readonly HostWidth[] = ["desktop", "mobile"];
export const DEFAULT_HOST_WIDTH: HostWidth = "desktop";

export const HOST_WIDTH_LABELS: Readonly<Record<HostWidth, string>> = { desktop: "Desktop", mobile: "Phone" };

export function isHostWidth(value: string): value is HostWidth {
  return HOST_WIDTHS.some((width) => width === value);
}

export function parseHostWidth(value: string | undefined): HostWidth {
  return HOST_WIDTHS.find((width) => width === value) ?? DEFAULT_HOST_WIDTH;
}

function readNumberToken(name: ExtensionLookTokenName): number {
  const { value } = EXTENSION_LOOK_TOKENS[name];
  if (typeof value !== "number") throw new Error(`The token ${name} is not a number.`);
  return value;
}

/** The size of the preview window for a width, in CSS pixels, from the tokens file. */
export function readFrameSize(width: HostWidth): { width: number; height: number } {
  return width === "desktop"
    ? { width: readNumberToken("size.frame-desktop-width"), height: readNumberToken("size.frame-desktop-height") }
    : { width: readNumberToken("size.frame-mobile-width"), height: readNumberToken("size.frame-mobile-height") };
}

export function readFrameBorder(): number {
  return readNumberToken("size.frame-border");
}
