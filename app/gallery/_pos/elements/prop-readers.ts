/** A property value that must be text, or `undefined` when the template left it unset. */
export function readText(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export function isOn(value: unknown): boolean {
  return value === true;
}
