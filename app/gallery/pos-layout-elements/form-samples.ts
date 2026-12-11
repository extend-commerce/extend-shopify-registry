// The markup of Shopify's own docs examples for the 13 form tags (ticket 41), each next to Shopify's screenshot.
// The wrapper gives the sample the same 80 point margins that Shopify's 648 point wide images have.
import type { LayoutSample } from "./layout-samples";

function onCanvas(html: string): string {
  return `<div style="padding: 24px 80px; background: #fcfcfd">${html}</div>`;
}

// A picker is hidden until a --show command, so the page opens these. The transform makes the page, not the window, the picker's frame.
function onPickerCanvas(html: string): string {
  return `<div data-open-pickers style="position: relative; height: 396px; transform: translateZ(0); background: #fcfcfd">${html}</div>`;
}

export const FORM_SAMPLES: readonly LayoutSample[] = [
  {
    name: "s-choice-list, s-choice",
    screenshot: "choicelist-default.png",
    html: onCanvas(
      `<s-choice-list><s-choice value="s" selected>Small</s-choice><s-choice value="m">Medium</s-choice><s-choice value="l">Large</s-choice><s-choice value="xl">Extra large</s-choice></s-choice-list>`,
    ),
  },
  {
    name: "s-choice-list with multiple",
    html: onCanvas(
      `<s-choice-list multiple><s-choice value="s" selected>Small</s-choice><s-choice value="m" selected>Medium</s-choice><s-choice value="l" disabled>Large (disabled)</s-choice></s-choice-list>`,
    ),
  },
  { name: "s-text-field", screenshot: "text-field-default.png", html: onCanvas(`<s-text-field label="Store name" value="Snowdevil" required></s-text-field>`) },
  {
    name: "s-text-field with details and error",
    html: onCanvas(
      `<s-text-field label="Product SKU" placeholder="Enter SKU" details="Use format: ABC-123"></s-text-field><br><s-text-field label="Product SKU" value="ABC" error="SKU already exists" required></s-text-field>`,
    ),
  },
  { name: "s-email-field", screenshot: "email-field-default.png", html: onCanvas(`<s-email-field label="Email" value="snowdevil@shopify.com" required></s-email-field>`) },
  { name: "s-number-field", screenshot: "number-field-default.png", html: onCanvas(`<s-number-field label="Item count" value="976" required></s-number-field>`) },
  {
    name: "s-number-field with a stepper",
    html: onCanvas(`<s-number-field controls="stepper" value="5" min="1" max="100"></s-number-field>`),
  },
  { name: "s-search-field", screenshot: "search-field-default.png", html: onCanvas(`<s-search-field placeholder="Search"></s-search-field>`) },
  {
    name: "s-text-area",
    screenshot: "text-area-default.png",
    html: onCanvas(`<s-text-area label="Shipping address" value="1776 Barnes Street, Orlando, FL 32801"></s-text-area>`),
  },
  {
    name: "s-switch",
    screenshot: "switch-default.png",
    html: `<div style="display: flex; gap: 10px; justify-content: center; padding: 24px; background: #fcfcfd"><s-switch></s-switch><s-switch defaultChecked></s-switch></div>`,
  },
  { name: "s-date-field", screenshot: "date-field-default.png", html: onCanvas(`<s-date-field label="Date" value="2025-10-08"></s-date-field>`) },
  { name: "s-time-field", screenshot: "time-field-default.png", html: onCanvas(`<s-time-field label="Time" value="11:42"></s-time-field>`) },
  {
    name: "s-date-picker (opened by the page)",
    screenshot: "date-picker-default.png",
    height: "396px",
    html: onPickerCanvas(`<s-date-picker value="2025-10-08"></s-date-picker>`),
  },
  {
    name: "s-date-spinner (opened by the page)",
    screenshot: "date-spinner-default.png",
    height: "396px",
    html: onPickerCanvas(`<s-date-spinner value="2021-09-17"></s-date-spinner>`),
  },
  {
    name: "s-time-picker (opened by the page)",
    screenshot: "time-spinner-default.png",
    height: "396px",
    html: onPickerCanvas(`<s-time-picker value="9:41"></s-time-picker>`),
  },
];
