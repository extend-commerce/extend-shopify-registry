import { definePosElements } from "./define-pos-elements";
import type { PosElement } from "./pos-element";

/** Creates an element, lets the test set it up, adds it to the page and waits for its first render. */
export async function mountElement<T extends PosElement>(tag: string, setUp: (element: T) => void = () => {}): Promise<T> {
  definePosElements();
  const element = document.createElement(tag) as T;
  setUp(element);
  document.body.append(element);
  await element.updateComplete;
  return element;
}

/** The CSS that the element derived from its properties, which is the second style element of its shadow root. */
export function readHostStyle(element: PosElement): string {
  return element.shadowRoot?.querySelectorAll("style")[1]?.textContent ?? "";
}

export function createChild(tag: string, attributes: Readonly<Record<string, string>> = {}, text = ""): HTMLElement {
  const child = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) child.setAttribute(name, value);
  child.textContent = text;
  return child;
}

/** Finds an element in the page by selector. Throws when it is missing, so a test fails at the lookup. */
export function findElement<T extends HTMLElement = PosElement>(selector: string, root: ParentNode = document): T {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLElement)) throw new Error(`No element matches ${selector}`);
  return found as T;
}
