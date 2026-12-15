import { BADGE_ICON_PATHS } from "./badge-icons";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const ICON_VIEW_BOX = "0 0 20 20";
const APPROXIMATE_SUFFIXES = ["-filled", "-half"];

function readOutlineName(name: string): string | undefined {
  const suffix = APPROXIMATE_SUFFIXES.find((candidate) => name.endsWith(candidate));
  return suffix ? name.slice(0, -suffix.length) : undefined;
}

/**
 * The Polaris outline for a checkout icon name. The package's list holds names that Polaris's set lacks.
 * A filled name borrows its outline, and a half star borrows the star, so the picture is close and `isExact` says it is not the same.
 * A name with nothing close returns `undefined`.
 */
export function readPolarisIcon(name: string): { readonly paths: string; readonly isExact: boolean } | undefined {
  const exact = BADGE_ICON_PATHS[name];
  if (exact) return { paths: exact, isExact: true };
  const outlineName = readOutlineName(name);
  const approximate = outlineName ? BADGE_ICON_PATHS[outlineName] : undefined;
  return approximate ? { paths: approximate, isExact: false } : undefined;
}

/** An svg of the icon, painted in the current text colour, or `undefined` when no outline is close. */
export function createPolarisIcon(name: string): SVGElement | undefined {
  const icon = readPolarisIcon(name);
  if (!icon) return undefined;
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("viewBox", ICON_VIEW_BOX);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.innerHTML = icon.paths;
  return svg;
}
