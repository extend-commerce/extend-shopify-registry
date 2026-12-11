export function createSlot(name?: string): HTMLSlotElement {
  const slot = document.createElement("slot");
  if (name) slot.name = name;
  return slot;
}

export function createElementWith<K extends keyof HTMLElementTagNameMap>(tagName: K, className: string, ...children: Node[]): HTMLElementTagNameMap[K] {
  const element = document.createElement(tagName);
  element.className = className;
  element.append(...children);
  return element;
}

export function createButton(className: string, label: string, text: string): HTMLButtonElement {
  const button = createElementWith("button", className);
  button.type = "button";
  button.textContent = text;
  button.setAttribute("aria-label", label);
  return button;
}

export function queryRequired<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`Shadow content is missing ${selector}`);
  return found;
}

export function hasAssignedContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).length > 0;
}

/** Sets the text of an element and hides it when there is none. */
export function showOptionalText(element: HTMLElement, text: unknown): void {
  const hasText = typeof text === "string" && text !== "";
  element.textContent = hasText ? text : "";
  element.hidden = !hasText;
}
