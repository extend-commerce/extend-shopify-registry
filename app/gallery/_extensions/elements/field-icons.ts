import { BADGE_ICON_PATHS } from "./badge-icons";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/** An icon from the checkout icon list, or `undefined` when the name has no drawing. */
export function drawFieldIcon(name: string | undefined): SVGElement | undefined {
  const paths = name === undefined ? undefined : BADGE_ICON_PATHS[name];
  if (!paths) return undefined;
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.innerHTML = paths;
  return svg;
}
