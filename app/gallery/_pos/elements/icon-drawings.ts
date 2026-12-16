import { KNOWN_POS_ICONS } from "../known-package-surface";

/**
 * One icon on a 24 unit grid. Shopify publishes no POS icon outlines, so every drawing here is ours: a
 * line icon that approximates the arrows in Shopify's icon image, drawn from the icon's name.
 */
export interface IconDrawing {
  /** Open or closed outlines, drawn with the icon colour. */
  readonly strokes?: readonly string[];
  /** Solid shapes in the icon colour. */
  readonly fills?: readonly string[];
  /** Outlines cut out of the solid shapes, drawn in the surface colour. */
  readonly knockouts?: readonly string[];
}

const RING = "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z";
const DOT_AT_BOTTOM = "M12 15.6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z";
const DOT_AT_TOP = "M12 6.6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z";
const TAG = "M11.5 4H5a1 1 0 0 0-1 1v6.5l8.3 8.3a1.4 1.4 0 0 0 2 0l5.7-5.7a1.4 1.4 0 0 0 0-2z";
const TAG_HOLE = "M8 7.5h.1";
const HEAD = "M12 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z";
const CART_BODY = "M3.5 4.5h2.5l2.2 10.5h9.5l2-7.5H7";
const CART_WHEELS = ["M9.5 18.1a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z", "M16.5 18.1a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z"];
const BOX = ["M12 3.5l8 4v9l-8 4-8-4v-9z", "M4 7.5l8 4 8-4", "M12 11.5v9"];
const BAG = ["M5 8h14l-1 12H6z", "M9 8V6.5a3 3 0 0 1 6 0V8"];
const EYE_OUTLINE = "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z";
const BROADCAST_RINGS = ["M7.5 7.5a6.4 6.4 0 0 0 0 9", "M16.5 7.5a6.4 6.4 0 0 1 0 9", "M5 5a10 10 0 0 0 0 14", "M19 5a10 10 0 0 1 0 14"];
const BROADCAST_CENTER = "M12 10.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z";
const WAREHOUSE = ["M3.5 10L12 4l8.5 6v10h-17z", "M8 20v-6h8v6"];
const GEAR_TICKS = "M18.9 12L21.4 12M16.9 16.9L18.6 18.6M12 18.9L12 21.4M7.1 16.9L5.4 18.6M5.1 12L2.6 12M7.1 7.1L5.4 5.4M12 5.1L12 2.6M16.9 7.1L18.6 5.4";

/** Shown for an icon name that has no drawing of its own. */
export const GENERIC_ICON_DRAWING: IconDrawing = {
  strokes: ["M7.5 4.5h9a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3z"],
  fills: ["M12 10.6a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z"],
};

/** Drawings that are not POS icon names. The banner uses them for its tone glyph. */
export const BANNER_GLYPH_DRAWINGS: Readonly<Record<"info" | "alert", IconDrawing>> = {
  info: { fills: ["M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19z"], knockouts: ["M12 11v5.5", "M12 7.8h.1"] },
  alert: { fills: ["M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19z"], knockouts: ["M12 7v6", "M12 16.4h.1"] },
};

/** The glyph of an extension tile, which is the app's icon on a device. Shopify's image shows a grid with a plus. */
export const TILE_GLYPH_DRAWING: IconDrawing = {
  fills: [
    "M4.5 3h5a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 9.5 11h-5A1.5 1.5 0 0 1 3 9.5v-5A1.5 1.5 0 0 1 4.5 3z",
    "M4.5 13h5a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 9.5 21h-5A1.5 1.5 0 0 1 3 19.5v-5A1.5 1.5 0 0 1 4.5 13z",
    "M14.5 13h5a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5h-5a1.5 1.5 0 0 1-1.5-1.5v-5a1.5 1.5 0 0 1 1.5-1.5z",
    "M16.1 2.5h1.8v3.6h3.6v1.8h-3.6v3.6h-1.8V7.9h-3.6V6.1h3.6z",
  ],
};

const DRAWN_ICONS: Readonly<Record<string, IconDrawing>> = {
  "alert-circle": { strokes: [RING, "M12 7.5v5"], fills: [DOT_AT_BOTTOM] },
  apps: { strokes: ["M4.5 4.5h6v6h-6z", "M4.5 13.5h6v6h-6z", "M13.5 13.5h6v6h-6z", "M16.5 4v7", "M13 7.5h7"] },
  "arrow-down": { strokes: ["M12 4v15", "M5.5 12.5L12 19l6.5-6.5"] },
  "arrow-left": { strokes: ["M20 12H5", "M11.5 5.5L5 12l6.5 6.5"] },
  "arrow-right": { strokes: ["M4 12h15", "M12.5 5.5L19 12l-6.5 6.5"] },
  "arrow-up": { strokes: ["M12 20V5", "M5.5 11.5L12 5l6.5 6.5"] },
  backspace: { strokes: ["M9 5.5h11v13H9L3.5 12z", "M12.5 9.5l5 5", "M17.5 9.5l-5 5"] },
  barcode: { fills: ["M4 5h1.5v14H4z", "M7 5h1v14H7z", "M10 5h2v14h-2z", "M14 5h1v14h-1z", "M17 5h1.5v14H17z", "M20 5h.5v14H20z"] },
  "battery-low": { strokes: ["M3.5 8h14v8h-14z", "M20 11v2"], fills: ["M5.5 10h3v4h-3z"] },
  "bolt-filled": { fills: ["M13 2.5L5 13.5h6l-1 8 8-11h-6z"] },
  bullet: { fills: ["M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"] },
  "camera-flip": { strokes: ["M4.5 8h3L9 5.5h6L16.5 8h3v11h-15z", "M10 12.4a2.3 2.3 0 0 1 4-.7", "M14 15.1a2.3 2.3 0 0 1-4 .7"] },
  "caret-down": { fills: ["M6 9h12l-6 7z"] },
  "caret-up": { fills: ["M6 15h12l-6-7z"] },
  cart: { strokes: [CART_BODY], fills: CART_WHEELS },
  "cart-down": { strokes: [CART_BODY, "M12.5 9v4", "M10.5 11.5l2 2 2-2"], fills: CART_WHEELS },
  "cart-filled": { fills: ["M3 4h3.3l.6 2.5H21l-2.2 8.5H8.7z", ...CART_WHEELS] },
  "cart-send": { strokes: [CART_BODY, "M10 11h5", "M13.5 9l2 2-2 2"], fills: CART_WHEELS },
  "cart-up": { strokes: [CART_BODY, "M12.5 13V9", "M10.5 10.5l2-2 2 2"], fills: CART_WHEELS },
  "chart-line": { strokes: ["M4 4v16h16", "M7.5 15l4-4.5 3 2.5 5-6"] },
  "chart-vertical": { fills: ["M5.5 12h3v8h-3z", "M10.5 5h3v15h-3z", "M15.5 9h3v11h-3z"] },
  check: { strokes: ["M5 12.5l4.5 4.5L19 7.5"] },
  "check-circle-filled": { fills: ["M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19z"], knockouts: ["M7.5 12.5l3 3 6-6.5"] },
  "chevron-down": { strokes: ["M6 9l6 6 6-6"] },
  "chevron-left": { strokes: ["M15 6l-6 6 6 6"] },
  "chevron-right": { strokes: ["M9 6l6 6-6 6"] },
  "chevron-up": { strokes: ["M6 15l6-6 6 6"] },
  circle: { strokes: [RING] },
  "clipboard-checklist": { strokes: ["M7 5.5h10v15H7z", "M9.5 3.5h5v4h-5z", "M9.5 12.5l1.5 1.5 3-3.5", "M9.5 17h5"] },
  clock: { strokes: [RING, "M12 7v5l3 2"] },
  collection: { strokes: ["M4.5 8h15v11h-15z", "M7 5h10", "M9.5 2.5h5"] },
  "credit-card": { strokes: ["M3.5 6h17v12h-17z", "M3.5 10h17", "M6.5 15h4"] },
  delete: { strokes: ["M4.5 7h15", "M9.5 7V4.5h5V7", "M6.5 7l1 13h9l1-13", "M10 11v5", "M14 11v5"] },
  delivery: { strokes: ["M3 6.5h11v10H3z", "M14 10h4l3 3v3.5h-7"], fills: ["M7.5 16.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z", "M17 16.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z"] },
  desktop: { strokes: ["M4 5h16v11H4z", "M9 20h6", "M12 16v4"] },
  disabled: { strokes: [RING, "M6 6l12 12"] },
  "disabled-filled": { fills: ["M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19z"], knockouts: ["M7.5 7.5l9 9"] },
  discount: { strokes: [TAG, TAG_HOLE] },
  "discount-add": { strokes: [TAG, TAG_HOLE, "M17 15.5v5", "M14.5 18h5"] },
  "discount-automatic": { strokes: [TAG, TAG_HOLE], fills: ["M15.5 13.5l-1.8 3h1.9l-.6 3 2.6-3.6h-1.9z"] },
  "discount-code": { strokes: [TAG, TAG_HOLE, "M14.5 15.2l-1.5 1.8 1.5 1.8", "M17.5 15.2l1.5 1.8-1.5 1.8"] },
  "discount-remove": { strokes: [TAG, TAG_HOLE, "M14.5 18h5"] },
  "drag-handle": { fills: ["M9 5.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z", "M15 5.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z", "M9 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z", "M15 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z", "M9 15.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z", "M15 15.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"] },
  drawer: { strokes: ["M4 14h16v5H4z", "M6 14l1.5-5h9L18 14", "M11 16.5h2"] },
  duplicate: { strokes: ["M9 9h10.5v10.5H9z", "M15 9V4.5H4.5V15H9"] },
  edit: { strokes: ["M5 19l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L9 18z", "M14.5 6.5l3 3"] },
  email: { strokes: ["M4 6h16v12H4z", "M4 7l8 6.5L20 7"] },
  exchange: { strokes: ["M5 8h14", "M15.5 4.5L19 8l-3.5 3.5", "M19 16H5", "M8.5 12.5L5 16l3.5 3.5"] },
  external: { strokes: ["M13 4.5h6.5V11", "M19.5 4.5L11 13", "M17.5 14v5.5h-13v-13H10"] },
  flag: { strokes: ["M6 20.5V4", "M6 5h12l-2.5 4 2.5 4H6"] },
  "gift-card": { strokes: ["M4 8h16v11H4z", "M3.5 8h17v3.5h-17", "M12 8v11", "M12 8c-1.5-3-5-3.5-5-1.5C7 8 12 8 12 8z", "M12 8c1.5-3 5-3.5 5-1.5 0 1.5-5 1.5-5 1.5z"] },
  "graduation-hat": { strokes: ["M12 5L2.5 9.5 12 14l9.5-4.5z", "M6.5 11.8V16c1.5 1.5 3.3 2.5 5.5 2.5s4-1 5.5-2.5v-4.2", "M21.5 9.5V15"] },
  grid: { strokes: ["M4.5 4.5h6v6h-6z", "M13.5 4.5h6v6h-6z", "M4.5 13.5h6v6h-6z", "M13.5 13.5h6v6h-6z"] },
  "hide-filled": { strokes: ["M3 12s3.5-6 9-6c1.6 0 3 .5 4.2 1.2", "M21 12s-3.5 6-9 6c-1.6 0-3-.5-4.2-1.2", "M4.5 4.5l15 15"] },
  home: { strokes: ["M4 11l8-7 8 7", "M6 10v9.5h12V10"] },
  "home-filled": { fills: ["M12 3.5L3 11.5h2.5V20h5v-5.5h3V20h5v-8.5H21z"] },
  image: {
    strokes: ["M7.5 4.5h9a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3z", "M4.5 16.5l4-4.5 3.5 3.5 2.5-2.5 5 5"],
    fills: ["M15.5 6.7a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z"],
  },
  images: { strokes: ["M7 7.5h12.5v12H7z", "M4.5 16.5V4.5H17", "M7 17l3.5-4 3 3 2-2 3 3"] },
  info: { strokes: [RING, "M12 11v5.5"], fills: [DOT_AT_TOP] },
  inventory: { strokes: [...WAREHOUSE, "M8 17h8"] },
  keypad: {
    fills: [6, 12, 18].flatMap((x) => [4.5, 9.5, 14.5].map((y) => `M${x} ${y - 1.5}a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z`)).concat("M12 18.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"),
  },
  link: { strokes: ["M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1", "M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"] },
  "list-bulleted": { strokes: ["M9 7h11", "M9 12h11", "M9 17h11"], fills: ["M4.5 5.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z", "M4.5 10.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z", "M4.5 15.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"] },
  "list-bulleted-filled": { strokes: ["M9 7h11", "M9 12h11", "M9 17h11"], fills: ["M4.5 5.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z", "M4.5 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z", "M4.5 15.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"] },
  live: { strokes: BROADCAST_RINGS, fills: [BROADCAST_CENTER] },
  "live-critical": { strokes: BROADCAST_RINGS, fills: ["M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"] },
  "live-none": { strokes: [...BROADCAST_RINGS, "M4 4l16 16"], fills: [BROADCAST_CENTER] },
  location: { strokes: ["M12 21s6.5-6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15 12 21 12 21z", "M12 7.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z"] },
  lock: { strokes: ["M6 11h12v9H6z", "M8.5 11V8a3.5 3.5 0 0 1 7 0v3"] },
  maximize: { strokes: ["M4.5 9.5v-5h5", "M14.5 4.5h5v5", "M19.5 14.5v5h-5", "M9.5 19.5h-5v-5"] },
  menu: { strokes: ["M4 7h16", "M4 12h16", "M4 17h16"] },
  "menu-filled": { fills: ["M4 5h16v2.5H4z", "M4 10.75h16v2.5H4z", "M4 16.5h16V19H4z"] },
  "menu-horizontal": { fills: ["M5 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z", "M12 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z", "M19 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z"] },
  minimize: { strokes: ["M4.5 9.5h5v-5", "M14.5 4.5v5h5", "M19.5 14.5h-5v5", "M9.5 19.5v-5h-5"] },
  minus: { strokes: ["M5 12h14"] },
  mobile: { strokes: ["M8 3.5h8a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z", "M11 18h2"] },
  money: { strokes: ["M3.5 7h17v10h-17z", "M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z", "M6.5 12h.1", "M17.5 12h.1"] },
  "money-split": { strokes: ["M3.5 7h17v10h-17z", "M12 7v10", "M7 12h.1", "M17 12h.1"] },
  note: { strokes: ["M6 4.5h12v15H6z", "M9 9h6", "M9 12.5h6", "M9 16h3"] },
  order: { strokes: BAG },
  "order-draft": { strokes: [...BAG, "M8 13h.1", "M12 13h.1", "M16 13h.1"] },
  "order-filled": { fills: ["M5 8h14l-1 12H6z"], strokes: ["M9 8V6.5a3 3 0 0 1 6 0V8"] },
  package: { strokes: ["M4 8l8-4 8 4v9l-8 4-8-4z", "M4 8l8 4 8-4", "M12 12v9", "M8 6l8 4"] },
  "package-cancel": { strokes: ["M12 3.5l8 4v5", "M4 7.5l8-4", "M4 7.5v9l8 4", "M4 7.5l8 4 8-4", "M14.5 15.5l5 5", "M19.5 15.5l-5 5"] },
  payment: { strokes: [RING, "M14 9.5c-.5-.8-1.3-1-2-1-1.2 0-2 .6-2 1.5s.8 1.3 2 1.6 2 .7 2 1.6-.8 1.5-2 1.5c-.8 0-1.6-.3-2-1", "M12 7v1.5", "M12 15.7V17"] },
  person: { strokes: [HEAD, "M5 20c.5-4 3.5-6 7-6s6.5 2 7 6"] },
  "person-add": { strokes: [HEAD, "M3.5 20c.4-3.6 3-5.5 6.5-5.5", "M18 8v6", "M15 11h6"] },
  "person-filled": { fills: ["M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", "M4.5 20.5c.5-4.2 3.6-6.5 7.5-6.5s7 2.3 7.5 6.5z"] },
  phablet: { strokes: ["M6.5 3.5h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z", "M11 17.5h2"] },
  "play-circle": { strokes: [RING], fills: ["M10 8.5v7l5.5-3.5z"] },
  plus: { strokes: ["M12 5v14", "M5 12h14"] },
  "point-of-sale": { strokes: ["M7 3.5h10a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z", "M8.5 7.5h7", "M9 12h.1", "M12 12h.1", "M15 12h.1", "M9 16h.1", "M12 16h.1", "M15 16h.1"] },
  print: { strokes: ["M7 8V4.5h10V8", "M7 17H4.5v-8h15v8H17", "M7 14h10v6H7z"] },
  product: { strokes: BOX },
  "product-filled": { fills: ["M12 3l8.5 4.25v9.5L12 21l-8.5-4.25v-9.5z"], knockouts: ["M3.8 7.2L12 11.3l8.2-4.1", "M12 11.3V20.5"] },
  profile: { strokes: [RING, "M12 7.8a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4z", "M6.8 18c.8-2.4 2.9-3.5 5.2-3.5s4.4 1.1 5.2 3.5"] },
  "question-circle-filled": { fills: ["M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19z"], knockouts: ["M9.7 9.6a2.4 2.4 0 1 1 3.6 2.1c-.9.5-1.3 1-1.3 2", "M12 16.6h.1"] },
  receipt: { strokes: ["M6 3.5h12v17l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5z", "M9 8.5h6", "M9 12h6"] },
  refresh: { strokes: ["M19 12a7 7 0 1 1-2-4.9", "M19 4.5V8h-3.5"] },
  return: { strokes: ["M9 6L4.5 10.5 9 15", "M4.5 10.5H15a4.5 4.5 0 0 1 0 9h-3"] },
  "scan-qr-code": { strokes: ["M4 8V4h4", "M16 4h4v4", "M20 16v4h-4", "M8 20H4v-4"], fills: ["M8 8h3v3H8z", "M13 8h3v3h-3z", "M8 13h3v3H8z"] },
  search: { strokes: ["M10.5 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z", "M16 16l5 5"] },
  send: { strokes: ["M20 4L10 14", "M20 4l-6.5 16-3.5-6-6-3.5z"] },
  settings: { strokes: ["M12 5.1a6.9 6.9 0 1 0 0 13.8 6.9 6.9 0 0 0 0-13.8z", "M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z", GEAR_TICKS] },
  sort: { strokes: ["M8 4.5v15", "M4.5 8L8 4.5 11.5 8", "M16 19.5v-15", "M12.5 16l3.5 3.5 3.5-3.5"] },
  "star-circle": { strokes: [RING], fills: ["M12 7.5l1.4 2.9 3.1.5-2.3 2.2.5 3.1-2.7-1.5-2.7 1.5.5-3.1-2.3-2.2 3.1-.5z"] },
  "star-filled": { fills: ["M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"] },
  store: { strokes: ["M4 9.5L5.5 4.5h13L20 9.5", "M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0", "M5.5 12.5V20h13v-7.5", "M10 20v-4.5h4V20"] },
  tablet: { strokes: ["M5 5.5h14a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z", "M17.5 12h.1"] },
  unlock: { strokes: ["M6 11h12v9H6z", "M8.5 11V8a3.5 3.5 0 0 1 6.8-1.2"] },
  variant: { strokes: ["M4.5 4.5h8v8h-8z", "M11.5 11.5h8v8h-8z", "M12.5 4.5h7v7", "M4.5 12.5v7h7"] },
  view: { strokes: [EYE_OUTLINE, "M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z"] },
  wallet: { strokes: ["M4.5 7.5h14a1.5 1.5 0 0 1 1.5 1.5v9.5H4.5z", "M4.5 7.5l12-3.5V7.5", "M16 13.2h.1"] },
  x: { strokes: ["M6 6l12 12", "M18 6L6 18"] },
  "x-circle": { strokes: [RING, "M9 9l6 6", "M15 9l-6 6"] },
};

/** Icon names that have no drawing of their own and show the generic glyph. */
export const GUESSED_ICON_NAMES: readonly string[] = KNOWN_POS_ICONS.filter((name) => !(name in DRAWN_ICONS));

export function readIconDrawing(name: string): IconDrawing {
  return DRAWN_ICONS[name] ?? GENERIC_ICON_DRAWING;
}
