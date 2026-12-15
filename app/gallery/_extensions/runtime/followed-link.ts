const EXTENSION_PAGE_PREFIX = "extension:";

/** What a click would have done in a real storefront, in words for the preview's notice. */
export function describeDestination(href: string): string {
  if (href.startsWith(EXTENSION_PAGE_PREFIX)) return `The buyer would open the extension page ${href.slice(EXTENSION_PAGE_PREFIX.length)}`;
  return `The buyer would go to ${href}`;
}

/**
 * The address a click on a link would follow, read from the event's path. The elements draw a real anchor inside
 * their shadow root, so the page would leave the preview if the click went through.
 */
export function findFollowedLink(path: readonly EventTarget[]): string | null {
  for (const node of path) {
    const href = readAddress(node);
    if (href) return href;
  }
  return null;
}

// A click on a link's own text lands on the s-link element, not on the anchor in its shadow root, so the path has no anchor.
function readAddress(node: EventTarget): string | null {
  if (node instanceof HTMLAnchorElement) return node.getAttribute("href");
  if (node instanceof HTMLElement && node.localName === "s-link") {
    const href = Reflect.get(node, "href");
    return typeof href === "string" ? href : null;
  }
  return null;
}

/** Whether a click is on a button or clickable that has no address, which is what opens an order action's modal. */
export function isPressOnAction(path: readonly EventTarget[]): boolean {
  const control = path.find((node): node is HTMLElement => node instanceof HTMLElement && (node.localName === "s-button" || node.localName === "s-clickable"));
  if (!control) return false;
  const href = Reflect.get(control, "href");
  return typeof href !== "string" || href === "";
}
