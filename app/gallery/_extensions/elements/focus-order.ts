const TABBABLE_SELECTOR = "a[href], button, input, select, textarea, summary, [tabindex]";

/** The element that has focus, found by stepping into each shadow root that holds it. */
export function readDeepActiveElement(): HTMLElement | null {
  let active: Element | null = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active instanceof HTMLElement ? active : null;
}

function isTabbable(element: HTMLElement): boolean {
  if (!element.matches(TABBABLE_SELECTOR)) return false;
  if (element.matches(":disabled") || element.getAttribute("tabindex") === "-1") return false;
  return !element.hidden;
}

/** True for an element that a visitor cannot reach: hidden, or an overlay that is closed (an overlay marks itself with `data-overlay`). */
function isUnreachable(element: Element): boolean {
  if (element instanceof HTMLElement && element.hidden) return true;
  return element.hasAttribute("data-overlay") && !element.hasAttribute("data-open");
}

function collectFrom(parent: ParentNode, found: HTMLElement[]): void {
  for (const child of Array.from(parent.children)) {
    if (child instanceof HTMLSlotElement) {
      for (const assigned of child.assignedElements({ flatten: true })) visit(assigned, found);
      continue;
    }
    visit(child, found);
  }
}

function visit(element: Element, found: HTMLElement[]): void {
  if (isUnreachable(element)) return;
  if (element instanceof HTMLElement && isTabbable(element)) found.push(element);
  collectFrom(element.shadowRoot ?? element, found);
}

/** Every element a Tab key press can reach inside a container, in order, across shadow roots and slots. */
export function collectTabbables(container: ParentNode): HTMLElement[] {
  const found: HTMLElement[] = [];
  collectFrom(container, found);
  return found;
}

/** Where focus goes after a Tab press at the end of a trapped container, or `undefined` when the browser can move it on its own. */
export function readWrappedFocusTarget(tabbables: readonly HTMLElement[], active: HTMLElement | null, isBackward: boolean): HTMLElement | undefined {
  const first = tabbables.at(0);
  const last = tabbables.at(-1);
  if (!first || !last) return undefined;
  const index = active ? tabbables.indexOf(active) : -1;
  if (isBackward) return index <= 0 ? last : undefined;
  return index === -1 || index === tabbables.length - 1 ? first : undefined;
}

/** True when `node` is `ancestor` or sits inside it, counting a shadow root's host as its parent. */
export function isComposedDescendant(ancestor: Node, node: Node | null): boolean {
  for (let current: Node | null = node; current; current = current.parentNode instanceof ShadowRoot ? current.parentNode.host : current.parentNode) {
    if (current === ancestor) return true;
  }
  return false;
}
