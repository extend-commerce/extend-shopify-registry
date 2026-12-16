const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

export function hasAssignedContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).length > 0;
}

export function createSlot(name?: string): HTMLSlotElement {
  const slot = document.createElement("slot");
  if (name) slot.name = name;
  return slot;
}

export function createElementWith(tagName: string, className: string, ...children: Node[]): HTMLElement {
  const element = document.createElement(tagName);
  element.className = className;
  element.append(...children);
  return element;
}

export function createSvgElement(tagName: string, attributes: Readonly<Record<string, string>> = {}, ...children: SVGElement[]): SVGElement {
  const element = document.createElementNS(SVG_NAMESPACE, tagName);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

export function queryRequired<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`Shadow content is missing ${selector}`);
  return found;
}

/** The parent of a node, stepping from a shadow root out to the element that hosts it. */
export function readParentAcrossShadowRoots(node: Node): Node | null {
  if (node.parentNode instanceof ShadowRoot) return node.parentNode.host;
  return node.parentNode;
}

/** The closest ancestor, across shadow roots, whose tag is one of `tagNames`. */
export function findEnclosingElement(node: Node, tagNames: readonly string[]): Element | null {
  for (let parent = readParentAcrossShadowRoots(node); parent; parent = readParentAcrossShadowRoots(parent)) {
    if (parent instanceof Element && tagNames.includes(parent.localName)) return parent;
  }
  return null;
}
