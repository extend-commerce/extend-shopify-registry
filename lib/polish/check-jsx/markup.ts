/** A lowercase tag that is not an s-* component and not a fragment. A capitalised name is the extension's own component. */
export function isHtmlElement(name: string): boolean {
  return name !== "" && /^[a-z]/.test(name) && !name.startsWith("s-");
}

export const STYLE_ATTRIBUTES = ["class", "className", "style"] as const;
