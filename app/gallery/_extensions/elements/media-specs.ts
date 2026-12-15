// Prop lists are the 2026-10 package types, read by scripts/read-extension-types.mjs. The drift test is the check.
import type { ElementSpec } from "../../_pos/elements/element-spec";
import { BADGE_SPEC } from "./element-specs";
import { keyword } from "./keyword-spec";

export const ICON_SPEC: ElementSpec = {
  tag: "s-icon",
  props: {
    tone: keyword(["auto","critical","custom","info","neutral","success","warning"]),
    size: keyword(["base","large","large-100","small","small-100","small-200"]),
    type: BADGE_SPEC.props.icon,
    id: { type: "string" },
  },
  events: [],
  slots: [],
};

export const IMAGE_SPEC: ElementSpec = {
  tag: "s-image",
  props: {
    border: keyword(["base","large","large-100","large-200","none"], { modifiers: ["auto","dashed","dotted","solid"], maxParts: 3 }),
    borderWidth: keyword(["base","large","large-100","large-200","none"], { maxParts: 4 }),
    borderRadius: keyword(["base","large","large-100","max","none","small","small-100"], { maxParts: 4 }),
    id: { type: "string" },
    accessibilityRole: keyword(["img","none","presentation"]),
    borderStyle: keyword(["auto","dashed","dotted","none","solid"], { maxParts: 4 }),
    inlineSize: keyword(["auto","fill"]),
    loading: keyword(["eager","lazy"]),
    alt: { type: "string" },
    aspectRatio: keyword([], { forms: ["ratio"] }),
    objectFit: keyword(["contain","cover"]),
    sizes: { type: "string" },
    src: { type: "string" },
    srcSet: { type: "string" },
  },
  events: [],
  slots: [],
};

export const IMAGE_GROUP_SPEC: ElementSpec = {
  tag: "s-image-group",
  props: {
    totalItems: { type: "number" },
  },
  events: [],
  slots: [],
};

export const PRODUCT_THUMBNAIL_SPEC: ElementSpec = {
  tag: "s-product-thumbnail",
  props: {
    size: keyword(["base","small","small-100"]),
    alt: { type: "string" },
    sizes: { type: "string" },
    src: { type: "string" },
    srcSet: { type: "string" },
    totalItems: { type: "number" },
  },
  events: [],
  slots: [],
};

export const PAYMENT_ICON_SPEC: ElementSpec = {
  tag: "s-payment-icon",
  props: {
    type: { type: "string" },
    accessibilityLabel: { type: "string" },
    id: { type: "string" },
  },
  events: [],
  slots: [],
};

export const QR_CODE_SPEC: ElementSpec = {
  tag: "s-qr-code",
  props: {
    border: keyword(["base","none"]),
    content: { type: "string" },
    size: keyword(["base","fill"]),
    accessibilityLabel: { type: "string" },
    logo: { type: "string" },
    id: { type: "string" },
  },
  events: ["error"],
  slots: [],
};

export const MAP_SPEC: ElementSpec = {
  tag: "s-map",
  props: {
    id: { type: "string" },
    accessibilityLabel: { type: "string" },
    blockSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    inlineSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    maxBlockSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    maxInlineSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    minBlockSize: keyword([], { allowsLength: true, forms: ["container"] }),
    minInlineSize: keyword([], { allowsLength: true, forms: ["container"] }),
    apiKey: { type: "string" },
    latitude: { type: "number" },
    longitude: { type: "number" },
    maxZoom: { type: "number" },
    minZoom: { type: "number" },
    zoom: { type: "number" },
  },
  events: ["boundschange","click","dblclick","viewchange"],
  slots: [],
};

export const MAP_MARKER_SPEC: ElementSpec = {
  tag: "s-map-marker",
  props: {
    command: keyword(["--auto","--hide","--show","--toggle"]),
    commandFor: { type: "string" },
    accessibilityLabel: { type: "string" },
    blockSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    inlineSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    latitude: { type: "number" },
    longitude: { type: "number" },
    clusterable: { type: "boolean" },
  },
  events: ["click"],
  slots: ["graphic"],
};

export const CHAT_SPEC: ElementSpec = {
  tag: "s-chat",
  props: {
    onready: { type: "object" },
    accessibilityLabel: { type: "object" },
    blockSize: { type: "object" },
    inlineSize: { type: "object" },
    contentWindow: { type: "object" },
  },
  events: ["ready"],
  slots: [],
};

export const AVATAR_SPEC: ElementSpec = {
  tag: "s-avatar",
  props: {
    initials: { type: "string" },
    src: { type: "string" },
    size: keyword(["base","large","large-200","small","small-200"]),
    alt: { type: "string" },
    id: { type: "string" },
  },
  events: ["error","load"],
  slots: [],
};
