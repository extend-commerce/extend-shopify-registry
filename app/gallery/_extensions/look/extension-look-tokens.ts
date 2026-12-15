// Every look value for the checkout and customer account preview lives here. Component images are 2x, so a measured image length is halved and marked derived.

const CHECKOUT_SCREENSHOTS = "packages/ui-extensions/docs/surfaces/checkout/screenshots/";
const ACCOUNT_SCREENSHOTS = "packages/ui-extensions/docs/surfaces/customer-account/screenshots/";
const APP_HOME_SCALE = "https://shopify.dev/docs/api/polaris/using-polaris-web-components#scale";
const NO_PIXELS = "No checkout stylesheet publishes this.";

export type TokenBasis = "measured" | "derived" | "guessed";
export type LookTokenValue = number | string;

export interface LookToken {
  readonly value: LookTokenValue;
  readonly basis: TokenBasis;
  readonly source: string;
  readonly note?: string;
}

function checkoutShot(fileName: string): string {
  return `${CHECKOUT_SCREENSHOTS}${fileName}`;
}

function accountShot(fileName: string): string {
  return `${ACCOUNT_SCREENSHOTS}${fileName}`;
}

function measured(value: LookTokenValue, source: string, note?: string): LookToken {
  return { value, basis: "measured", source, ...(note ? { note } : {}) };
}

function derived(value: number, source: string, imagePixels: number, note?: string): LookToken {
  return {
    value,
    basis: "derived",
    source,
    note: `${imagePixels} image pixels, halved because the component images are 2x.${note ? ` ${note}` : ""}`,
  };
}

function guessed(value: LookTokenValue, source: string, note?: string): LookToken {
  return { value, basis: "guessed", source, ...(note ? { note } : {}) };
}

function space(value: number): LookToken {
  return guessed(value, APP_HOME_SCALE, "The published table is for App Home. Checkout does not publish a second table, so using it here is a guess.");
}

export const EXTENSION_LOOK_TOKENS = {
  "color.text": measured("#1c1c1c", checkoutShot("banner-default.png")),
  "color.text-subdued": guessed("#616161", "Subdued text is named in the types and is not in the measured banner or field images.", NO_PIXELS),
  "color.action": measured("#005bd3", checkoutShot("button-default.png"), "The primary button fill."),
  "color.on-action": measured("#ffffff", checkoutShot("button-default.png"), "The primary button label."),
  "color.link": measured("#005bd3", checkoutShot("button-default.png"), "The secondary button label is the same blue as the primary fill."),
  "color.surface": measured("#ffffff", checkoutShot("text-field-default.png")),
  "color.secondary-fill": measured("#fafbfb", checkoutShot("button-default.png"), "The secondary button fill."),
  "color.subdued-fill": measured("#f5f5f5", checkoutShot("banner-default.png")),
  "color.border": measured("#dedede", checkoutShot("text-field-default.png")),
  "color.border-subdued": measured("#e3e3e3", checkoutShot("banner-default.png"), "The banner edge."),
  "color.banner-fill": measured("#f5f5f5", checkoutShot("banner-default.png"), "The info banner. The file does not show the other tones."),
  "color.banner-border": measured("#e3e3e3", checkoutShot("banner-default.png")),
  "color.page": measured("#f6f5ff", checkoutShot("supported-locations-information.png"), "The pale page behind the checkout sheet."),
  "color.scrim": measured("#646464", checkoutShot("modal-default.png")),
  "color.account-page": measured("#fafbfb", accountShot("page-default.png"), "The page behind the customer account card."),
  "color.success-fill": guessed("#e7f6ec", "Success, warning and critical banner fills are not in banner-default.png.", NO_PIXELS),
  "color.success-text": guessed("#0c5132", "Success, warning and critical banner fills are not in banner-default.png.", NO_PIXELS),
  "color.warning-fill": guessed("#fff4e5", "Success, warning and critical banner fills are not in banner-default.png.", NO_PIXELS),
  "color.warning-text": guessed("#8a6116", "Success, warning and critical banner fills are not in banner-default.png.", NO_PIXELS),
  "color.critical": guessed("#c70a24", "No image shows a critical button or progress fill.", NO_PIXELS),
  "color.critical-fill": guessed("#fde8e8", "Success, warning and critical banner fills are not in banner-default.png.", NO_PIXELS),
  "color.critical-text": guessed("#8e1f0b", "Success, warning and critical banner fills are not in banner-default.png.", NO_PIXELS),
  "color.info-text": measured("#1c1c1c", checkoutShot("banner-default.png"), "The info banner text."),
  "color.neutral-text": guessed("#1c1c1c", "Neutral text borrows the measured banner text. No neutral badge was measured.", NO_PIXELS),
  "color.neutral-fill": guessed("#f5f5f5", "Neutral fill borrows the measured banner fill. No neutral badge was measured.", NO_PIXELS),
  "color.mark": guessed("#fff1a8", "No image shows marked text.", NO_PIXELS),
  "color.skeleton": guessed("#f5f5f5", "No skeleton image was measured. It borrows the banner fill.", NO_PIXELS),
  "color.spinner-track": guessed("#fafbfb", "The spinner file is a gif and was not measured. The track borrows the secondary button fill.", NO_PIXELS),

  "space.none": space(0),
  "space.small-500": space(2),
  "space.small-400": space(4),
  "space.small-300": space(6),
  "space.small-200": space(8),
  "space.small-100": space(12),
  "space.small": space(12),
  "space.base": space(16),
  "space.large": space(20),
  "space.large-100": space(20),
  "space.large-200": space(24),
  "space.large-300": space(32),
  "space.large-400": space(40),
  "space.large-500": space(48),

  "radius.none": guessed(0, "The keyword none means sharp corners.", NO_PIXELS),
  "radius.small-100": guessed(2, "No radius table is published for checkout.", NO_PIXELS),
  "radius.small": guessed(4, "No radius table is published for checkout.", NO_PIXELS),
  "radius.base": guessed(8, "No radius table is published for checkout.", NO_PIXELS),
  "radius.large": guessed(12, "No radius table is published for checkout.", NO_PIXELS),
  "radius.large-100": guessed(16, "No radius table is published for checkout.", NO_PIXELS),
  "radius.max": guessed(999, "The keyword max means a pill.", NO_PIXELS),
  "radius.button": derived(7.5, checkoutShot("button-default.png"), 15, "The corner inset of the primary button."),
  "radius.banner": derived(5.5, checkoutShot("banner-default.png"), 11, "The corner inset of the banner."),

  "size.button-height": derived(51, checkoutShot("button-default.png"), 102),
  "size.field-height": derived(52, checkoutShot("text-field-default.png"), 104),
  "size.border-base": guessed(1, "The field border is a hairline. The image was not measured as a width.", NO_PIXELS),
  "size.border-large": guessed(2, "Border width keywords have no published pixels.", NO_PIXELS),
  "size.border-large-100": guessed(3, "Border width keywords have no published pixels.", NO_PIXELS),
  "size.border-large-200": guessed(4, "Border width keywords have no published pixels.", NO_PIXELS),
  "size.divider": guessed(1, "No divider image was measured.", NO_PIXELS),
  "size.sr-only": guessed(1, "The clip box for screen-reader-only text.", NO_PIXELS),
  "size.list-inset": guessed(20, "No list image was measured.", NO_PIXELS),
  "size.badge-small-100": guessed(18, "No badge image was measured.", NO_PIXELS),
  "size.badge-small": guessed(22, "No badge image was measured.", NO_PIXELS),
  "size.badge-base": guessed(26, "No badge image was measured.", NO_PIXELS),
  "size.badge-icon": guessed(14, "No badge image was measured.", NO_PIXELS),
  "size.spinner-small-100": guessed(12, "The spinner file is a gif and was not measured.", NO_PIXELS),
  "size.spinner-small": guessed(16, "The spinner file is a gif and was not measured.", NO_PIXELS),
  "size.spinner-base": guessed(20, "The spinner file is a gif and was not measured.", NO_PIXELS),
  "size.spinner-large": guessed(28, "The spinner file is a gif and was not measured.", NO_PIXELS),
  "size.spinner-large-100": guessed(36, "The spinner file is a gif and was not measured.", NO_PIXELS),
  "size.progress": guessed(8, "No progress image was measured.", NO_PIXELS),
  "size.skeleton-line": guessed(14, "No skeleton image was measured. One line of body text.", NO_PIXELS),
  "size.icon": guessed(20, "Polaris icons are drawn on a 20 unit grid.", NO_PIXELS),

  "color.scrim-translucent": guessed("rgba(0, 0, 0, 0.6)", checkoutShot("modal-default.png"), "The measured scrim #646464 (color.scrim) is a flat grey read from a screenshot of a whole page. Over a white page it equals black at about 60% opacity, so the preview draws that. Whether Shopify's scrim is black, or at what opacity, is unverified."),
  "color.overlay-shadow": guessed("rgba(0, 0, 0, 0.24)", "No image measures the shadow of a modal, sheet or popover.", NO_PIXELS),
  "color.avatar-fill": guessed("#e3e3e3", "The avatar image was not measured. The fill borrows the banner edge colour.", NO_PIXELS),
  "color.stand-in-fill": guessed("#eef1f3", "Map, chat and payment icon stand-ins have no artwork to measure.", NO_PIXELS),
  "color.stand-in-line": guessed("#c9cccf", "Map, chat and payment icon stand-ins have no artwork to measure.", NO_PIXELS),
  "color.thumbnail-badge": guessed("#303030", "The product thumbnail image was not measured.", NO_PIXELS),
  "color.thumbnail-badge-text": guessed("#ffffff", "The product thumbnail image was not measured.", NO_PIXELS),
  "layer.overlay": guessed("1000", "Overlays sit above the page and its stand-in chrome. No stylesheet publishes a layer.", NO_PIXELS),
  "layer.popover": guessed("1100", "A popover or tooltip opened from a modal has to draw above the modal.", NO_PIXELS),
  "size.modal-small-100": guessed(320, "The modal image is a cropped thumbnail, so its panel width is no guide to a real modal.", NO_PIXELS),
  "size.modal-small": guessed(400, "The modal image is a cropped thumbnail, so its panel width is no guide to a real modal.", NO_PIXELS),
  "size.modal-base": guessed(480, "The modal image is a cropped thumbnail, so its panel width is no guide to a real modal.", NO_PIXELS),
  "size.modal-large": guessed(640, "The modal image is a cropped thumbnail, so its panel width is no guide to a real modal.", NO_PIXELS),
  "size.modal-large-100": guessed(800, "The modal image is a cropped thumbnail, so its panel width is no guide to a real modal.", NO_PIXELS),
  "size.sheet-width": guessed(640, "No sheet image was measured. A sheet fills the width on a phone and stops at this width on a desktop.", NO_PIXELS),
  "size.popover-min": guessed(200, "No popover image was measured.", NO_PIXELS),
  "size.popover-max": guessed(360, "No popover image was measured.", NO_PIXELS),
  "size.menu-min": guessed(180, "The menu image was not measured.", NO_PIXELS),
  "size.tooltip-max": guessed(240, "No tooltip image was measured.", NO_PIXELS),
  "size.chip-height": guessed(28, "No chip image was measured.", NO_PIXELS),
  "size.chip-graphic": guessed(16, "No chip image was measured.", NO_PIXELS),
  "size.icon-small-200": guessed(12, "No icon image gives these sizes.", NO_PIXELS),
  "size.icon-small-100": guessed(14, "No icon image gives these sizes.", NO_PIXELS),
  "size.icon-small": guessed(16, "No icon image gives these sizes.", NO_PIXELS),
  "size.icon-base": guessed(20, "No icon image gives these sizes.", NO_PIXELS),
  "size.icon-large": guessed(24, "No icon image gives these sizes.", NO_PIXELS),
  "size.icon-large-100": guessed(28, "No icon image gives these sizes.", NO_PIXELS),
  "size.avatar-small-200": guessed(24, "The avatar image was not measured.", NO_PIXELS),
  "size.avatar-small": guessed(32, "The avatar image was not measured.", NO_PIXELS),
  "size.avatar-base": guessed(40, "The avatar image was not measured.", NO_PIXELS),
  "size.avatar-large": guessed(56, "The avatar image was not measured.", NO_PIXELS),
  "size.avatar-large-200": guessed(72, "The avatar image was not measured.", NO_PIXELS),
  "size.thumbnail-small-100": guessed(40, "The product thumbnail image was not measured.", NO_PIXELS),
  "size.thumbnail-small": guessed(56, "The product thumbnail image was not measured.", NO_PIXELS),
  "size.thumbnail-base": guessed(72, "The product thumbnail image was not measured.", NO_PIXELS),
  "size.thumbnail-badge": guessed(20, "The product thumbnail image was not measured.", NO_PIXELS),
  "size.image-group-cell": guessed(48, "The image group image was not measured.", NO_PIXELS),
  "size.payment-icon-width": guessed(38, "Payment icon artwork is not drawn, so the width of a real icon is a guess.", NO_PIXELS),
  "size.payment-icon-height": guessed(24, "Payment icon artwork is not drawn, so the height of a real icon is a guess.", NO_PIXELS),
  "size.qr-base": guessed(160, "The QR code image was not measured.", NO_PIXELS),
  "size.qr-logo-share": guessed("20%", "The share of the code that a centred logo covers. Level M error correction survives about 15% damage, so the logo stays below that area.", NO_PIXELS),
  "size.map-height": guessed(240, "The map image was not measured. A real map has the height the extension gives it.", NO_PIXELS),
  "size.map-control": guessed(32, "The map image was not measured.", NO_PIXELS),
  "size.map-marker": guessed(28, "The map marker image was not measured.", NO_PIXELS),
  "size.map-grid": guessed(48, "The stand-in map draws a plain grid. No real map tile is shown.", NO_PIXELS),
  "size.chat-width": guessed(320, "The chat image was not measured. The real chat is the app's own window.", NO_PIXELS),
  "size.chat-height": guessed(420, "The chat image was not measured. The real chat is the app's own window.", NO_PIXELS),
  "size.announcement-close": guessed(24, "The announcement image was not measured.", NO_PIXELS),
  "size.overlay-margin": guessed(16, "No image measures the gap between a modal and the screen edge.", NO_PIXELS),
  "motion.tooltip-delay": guessed("400ms", "Interest invokers wait about half a second on hover in browsers. The preview waits a little less.", NO_PIXELS),

  "font.family": guessed("-apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif", "Merchants pick the checkout font. No default family is published.", NO_PIXELS),
  "font.size-body": guessed(14, "Text size was not measured from the screenshots.", NO_PIXELS),
  "font.size-small": guessed(12, "Text size was not measured from the screenshots.", NO_PIXELS),
  "font.size-heading": guessed(20, "Text size was not measured from the screenshots.", NO_PIXELS),
  "font.weight-regular": guessed("400", NO_PIXELS),
  "font.weight-strong": guessed("650", NO_PIXELS),
  "font.weight-heading": guessed("650", NO_PIXELS),
  "font.line-height": guessed("1.4", NO_PIXELS),

  "state.focus-width": guessed(2, NO_PIXELS),
  "state.disabled-opacity": guessed("0.45", NO_PIXELS),
  "motion.fast": guessed("150ms", NO_PIXELS),
  "motion.spin": guessed("0.8s", NO_PIXELS),
  "motion.loading": guessed("1.4s", NO_PIXELS),
} as const satisfies Record<string, LookToken>;

export type ExtensionLookTokenName = keyof typeof EXTENSION_LOOK_TOKENS;

const CSS_VARIABLE_PREFIX = "--ext-";

export function toCssVariableName(tokenName: string): string {
  return `${CSS_VARIABLE_PREFIX}${tokenName.replaceAll(".", "-")}`;
}

export function toCssValue(value: LookTokenValue): string {
  return typeof value === "number" ? `${value}px` : value;
}

export function toCssVariables(tokens: Readonly<Record<string, LookToken>> = EXTENSION_LOOK_TOKENS): Record<string, string> {
  return Object.fromEntries(Object.entries(tokens).map(([name, token]) => [toCssVariableName(name), toCssValue(token.value)]));
}

export function applyExtensionLook(target: HTMLElement, tokens: Readonly<Record<string, LookToken>> = EXTENSION_LOOK_TOKENS): void {
  for (const [name, value] of Object.entries(toCssVariables(tokens))) target.style.setProperty(name, value);
}
