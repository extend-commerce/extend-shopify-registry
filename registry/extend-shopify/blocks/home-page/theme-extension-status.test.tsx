// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ThemeExtensionStatus } from "./theme-extension-status";
import { type ThemeBlockStatus } from "./theme-extensions";

const BLOCKS: ThemeBlockStatus[] = [
  { id: "price-lists/price-list", name: "Price list", isOn: true, isUnavailable: false },
  { id: "price-lists/price-embed", name: "Price embed", isOn: false, isUnavailable: false },
  { id: "price-lists/old-embed", name: "Old embed", isOn: false, isUnavailable: true },
];

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function renderStatus(blocks: readonly ThemeBlockStatus[]): void {
  act(() => {
    root.render(<ThemeExtensionStatus blocks={blocks} themeEditorHref="#theme-editor" />);
  });
}

describe("ThemeExtensionStatus", () => {
  it("names each block’s status, and offers Add to theme only for one that is off", () => {
    renderStatus(BLOCKS);

    expect(container.querySelector('[heading="Theme app extensions"]')).not.toBeNull();
    expect(container.textContent).toContain("On");
    expect(container.textContent).toContain("Off");
    expect(container.textContent).toContain("Unavailable");
    const addLinks = [...container.querySelectorAll("s-button")].filter((button) => button.textContent === "Add to theme");
    expect(addLinks).toHaveLength(1);
    expect(addLinks[0]?.getAttribute("href")).toBe("#theme-editor");
  });

  it("renders nothing when the app has no theme block", () => {
    renderStatus([]);

    expect(container.textContent).toBe("");
  });
});
