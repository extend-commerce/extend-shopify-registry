const CORNER_PROPERTIES = ["border-start-start-radius", "border-start-end-radius", "border-end-end-radius", "border-end-start-radius"] as const;

function toRadiusValue(keyword: string): string {
  if (keyword === "none") return "0";
  if (keyword === "max") return "var(--pos-radius-pill)";
  return `var(--pos-space-${keyword})`;
}

/**
 * Spreads one to four radius keywords over the four corners, in the flow-relative order Shopify's types
 * describe: start-start, start-end, end-end, end-start. The keywords borrow the spacing scale, since POS publishes no radius scale.
 */
export function describeBorderRadius(value: unknown): string[] {
  const words = typeof value === "string" ? value.split(/\s+/).filter(Boolean) : [];
  const [first, second = first, third = first, fourth = second] = words;
  if (first === undefined) return [];
  const corners = words.length === 2 ? [first, second, first, second] : [first, second, third, fourth];
  return CORNER_PROPERTIES.map((property, index) => `${property}: ${toRadiusValue(corners[index])}`);
}
