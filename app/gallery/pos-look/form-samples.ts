// The markup of Shopify's own docs examples for the 13 form tags, each next to Shopify's screenshot.
import type { TagSample } from "./tag-sample";

const PICKER_NOTE = "Shopify's example has a Show button that opens the picker. The page opens it itself, since the image shows it open.";

export const FORM_SAMPLES: readonly TagSample[] = [
  {
    name: "s-choice-list, s-choice",
    tags: ["s-choice-list", "s-choice"],
    example: "ChoiceList/examples/default.html",
    screenshot: "choicelist-default.png",
    html: `<s-choice-list><s-choice value="s" selected>Small</s-choice><s-choice value="m">Medium</s-choice><s-choice value="l">Large</s-choice><s-choice value="xl">Extra large</s-choice></s-choice-list>`,
  },
  { name: "s-text-field", tags: ["s-text-field"], example: "TextField/examples/default.html", screenshot: "text-field-default.png", html: `<s-text-field label="Store name" value="Snowdevil" required></s-text-field>` },
  { name: "s-email-field", tags: ["s-email-field"], example: "EmailField/examples/default.html", screenshot: "email-field-default.png", html: `<s-email-field label="Email" value="snowdevil@shopify.com" required></s-email-field>` },
  { name: "s-number-field", tags: ["s-number-field"], example: "NumberField/examples/default.html", screenshot: "number-field-default.png", html: `<s-number-field label="Item count" value="976" required></s-number-field>` },
  { name: "s-search-field", tags: ["s-search-field"], example: "SearchField/examples/default.html", screenshot: "search-field-default.png", html: `<s-search-field placeholder="Search"></s-search-field>` },
  {
    name: "s-text-area",
    tags: ["s-text-area"],
    example: "TextArea/examples/default.html",
    screenshot: "text-area-default.png",
    html: `<s-text-area label="Shipping address" value="1776 Barnes Street, Orlando, FL 32801"></s-text-area>`,
  },
  {
    name: "s-switch",
    tags: ["s-switch"],
    example: "Switch/examples/default.html",
    screenshot: "switch-default.png",
    isCentered: true,
    note: "The page puts the two switches side by side, as Shopify's image shows them.",
    html: `<div style="display: flex; gap: 10px"><s-switch></s-switch><s-switch defaultChecked></s-switch></div>`,
  },
  { name: "s-date-field", tags: ["s-date-field"], example: "DateField/examples/default.html", screenshot: "date-field-default.png", html: `<s-date-field label="Date" value="2025-10-08"></s-date-field>` },
  { name: "s-time-field", tags: ["s-time-field"], example: "TimeField/examples/default.html", screenshot: "time-field-default.png", html: `<s-time-field label="Time" value="11:42"></s-time-field>` },
  {
    name: "s-date-picker",
    tags: ["s-date-picker"],
    example: "DatePicker/examples/default.html",
    screenshot: "date-picker-default.png",
    isCentered: true,
    opens: "s-date-picker",
    note: PICKER_NOTE,
    html: `<s-date-picker value="2025-10-08"></s-date-picker>`,
  },
  {
    name: "s-date-spinner",
    tags: ["s-date-spinner"],
    example: "DateSpinner/examples/default.html",
    screenshot: "date-spinner-default.png",
    isCentered: true,
    opens: "s-date-spinner",
    note: PICKER_NOTE,
    html: `<s-date-spinner value="2021-09-17"></s-date-spinner>`,
  },
  {
    name: "s-time-picker",
    tags: ["s-time-picker"],
    example: "TimePicker/examples/default.html",
    screenshot: "time-spinner-default.png",
    isCentered: true,
    opens: "s-time-picker",
    note: `${PICKER_NOTE} Shopify names its image time-spinner-default.png.`,
    html: `<s-time-picker value="9:41"></s-time-picker>`,
  },
  {
    name: "s-choice-list with multiple",
    tags: [],
    note: "Not a Shopify example. The multiple-choice square is a guess, because Shopify's images only show radios.",
    html: `<s-choice-list multiple><s-choice value="s" selected>Small</s-choice><s-choice value="m" selected>Medium</s-choice><s-choice value="l" disabled>Large (disabled)</s-choice></s-choice-list>`,
  },
  {
    name: "s-text-field with details and error",
    tags: [],
    note: "Not a Shopify example. No image shows a details line or an error.",
    html: `<s-text-field label="Product SKU" placeholder="Enter SKU" details="Use format: ABC-123"></s-text-field><br><s-text-field label="Product SKU" value="ABC" error="SKU already exists" required></s-text-field>`,
  },
  {
    name: "s-number-field with a stepper",
    tags: [],
    note: "Not a Shopify example. No image shows the stepper.",
    html: `<s-number-field controls="stepper" value="5" min="1" max="100"></s-number-field>`,
  },
];
