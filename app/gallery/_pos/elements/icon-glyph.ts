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

export function createGlyph(drawing: IconDrawing): SVGElement {
  return createSvgElement(
    "svg",
    { class: "glyph", viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" },
    ...createPaths(drawing.fills, "fill"),
    ...createPaths(drawing.strokes, "stroke"),
    ...createPaths(drawing.knockouts, "knockout"),
  );
}
