// Shopify's page and block screenshots show the app's own name and icon in a row of host chrome.
// Shopify's images use the placeholder "App name". The preview has no real app to name.
export const APP_NAME_PLACEHOLDER = "App name";

export function createAppIcon(): HTMLElement {
  const icon = document.createElement("span");
  icon.className = "app-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.append(document.createElement("i"), document.createElement("i"));
  return icon;
}

export const APP_ICON_STYLES = `
  .app-icon { position: relative; flex-shrink: 0; inline-size: var(--pos-size-app-icon); block-size: var(--pos-size-app-icon); border-radius: var(--pos-radius-control); background: var(--pos-color-field-fill); }
  .app-icon i { position: absolute; border-radius: var(--pos-radius-pill); }
  .app-icon i:first-child { inset: 35% 35% 0 0; background: var(--pos-color-action); }
  .app-icon i:last-child { inset: 0 0 35% 35%; background: var(--pos-color-info-fill); }
`;

export function createCloseGlyph(): SVGElement {
  const namespace = "http://www.w3.org/2000/svg";
  const glyph = document.createElementNS(namespace, "svg");
  glyph.setAttribute("viewBox", "0 0 24 24");
  glyph.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(namespace, "path");
  path.setAttribute("d", "M5 5 19 19M19 5 5 19");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "2");
  path.setAttribute("stroke-linecap", "round");
  glyph.append(path);
  return glyph;
}

export function createBackGlyph(): SVGElement {
  const namespace = "http://www.w3.org/2000/svg";
  const glyph = document.createElementNS(namespace, "svg");
  glyph.setAttribute("viewBox", "0 0 24 24");
  glyph.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(namespace, "path");
  path.setAttribute("d", "M15 4 7 12l8 8");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "2");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  glyph.append(path);
  return glyph;
}
