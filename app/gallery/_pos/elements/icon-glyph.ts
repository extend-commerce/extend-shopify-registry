import type { IconDrawing } from "./icon-drawings";
import { createSvgElement } from "./shadow-dom";

/** Styles for the svg that `createGlyph` builds. A shadow root that draws a glyph includes them. */
export const GLYPH_STYLES = `
  .glyph { display: block; inline-size: 100%; block-size: 100%; overflow: visible; }
  .glyph .stroke { fill: none; stroke: currentColor; stroke-width: var(--pos-icon-stroke-width); stroke-linecap: round; stroke-linejoin: round; }
  .glyph .fill { fill: currentColor; stroke: none; }
  .glyph .knockout { fill: none; stroke: var(--pos-color-surface); stroke-width: var(--pos-icon-stroke-width); stroke-linecap: round; stroke-linejoin: round; }
`;

function createPaths(paths: readonly string[] | undefined, className: string): SVGElement[] {
  return (paths ?? []).map((path) => createSvgElement("path", { d: path, class: className }));
}

// Shopify's sizes (a 16 point icon, a 72 point image mark) are the visible glyph, so the 24 unit grid is cropped to the 20 units the drawings use.
const GLYPH_VIEW_BOX = "2 2 20 20";

export function createGlyph(drawing: IconDrawing): SVGElement {
  return createSvgElement(
    "svg",
    { class: "glyph", viewBox: GLYPH_VIEW_BOX, "aria-hidden": "true", focusable: "false" },
    ...createPaths(drawing.fills, "fill"),
    ...createPaths(drawing.strokes, "stroke"),
    ...createPaths(drawing.knockouts, "knockout"),
  );
}
