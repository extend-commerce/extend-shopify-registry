// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { describeDestination, findFollowedLink, isPressOnAction } from "./followed-link";

function createAnchor(href: string | null): HTMLAnchorElement {
  const anchor = document.createElement("a");
  if (href !== null) anchor.setAttribute("href", href);
  return anchor;
}

function createControl(tag: string, href?: string): HTMLElement {
  const control = document.createElement(tag);
  if (href !== undefined) Object.assign(control, { href });
  return control;
}

describe("following a link in the preview", () => {
  it("finds the address of the anchor on the click's path", () => {
    expect(findFollowedLink([document.createElement("span"), createAnchor("https://example.com/a"), document.body])).toBe("https://example.com/a");
  });

  it("finds nothing when no anchor has an address", () => {
    expect(findFollowedLink([createAnchor(null), document.body])).toBeNull();
  });

  it("finds the address of an s-link that the click landed on, because the click on its text has no anchor on the path", () => {
    expect(findFollowedLink([createControl("s-link", "extension:wishlist/"), document.body])).toBe("extension:wishlist/");
    expect(findFollowedLink([createControl("s-link"), document.body])).toBeNull();
  });

  it("says where the buyer would go, and names an extension page", () => {
    expect(describeDestination("https://example.com/a")).toBe("The buyer would go to https://example.com/a");
    expect(describeDestination("extension:wishlist/")).toBe("The buyer would open the extension page wishlist/");
  });

  it("treats a button without an address as the press that opens an action, and a button with one as a link", () => {
    expect(isPressOnAction([document.createElement("span"), createControl("s-button")])).toBe(true);
    expect(isPressOnAction([createControl("s-button", "extension:wishlist/")])).toBe(false);
    expect(isPressOnAction([createControl("s-text")])).toBe(false);
  });
});
