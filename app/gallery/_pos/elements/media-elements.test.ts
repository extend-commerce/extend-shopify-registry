// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { KNOWN_POS_ICONS } from "../known-package-surface";
import { definePosElements } from "./define-pos-elements";
import { GENERIC_ICON_DRAWING, GUESSED_ICON_NAMES, readIconDrawing } from "./icon-drawings";
import { mountElement, readHostStyle } from "./mount-for-test";
import { buildQrSvgPath } from "./media-elements";
import { encodeQrMatrix } from "./qr-code-matrix";

beforeAll(() => definePosElements());

afterEach(() => {
  document.body.replaceChildren();
});

function readPlaceholder(element: HTMLElement): HTMLElement | null {
  return element.shadowRoot?.querySelector<HTMLElement>(".placeholder") ?? null;
}

describe("s-icon", () => {
  it("draws every icon name in Shopify's list", async () => {
    for (const name of KNOWN_POS_ICONS) {
      const icon = await mountElement("s-icon", (element) => Object.assign(element, { type: name }));
      expect(icon.shadowRoot?.querySelectorAll(".glyph path").length, name).toBeGreaterThan(0);
    }
  });

  it("marks the names that show the generic glyph as guessed, and no others", async () => {
    const drawn = await mountElement("s-icon", (element) => Object.assign(element, { type: "arrow-up" }));
    expect(drawn.hasAttribute("data-guessed")).toBe(false);
    expect(GUESSED_ICON_NAMES.length).toBeGreaterThan(0);
    for (const name of GUESSED_ICON_NAMES) {
      expect(readIconDrawing(name), name).toBe(GENERIC_ICON_DRAWING);
      const icon = await mountElement("s-icon", (element) => Object.assign(element, { type: name }));
      expect(icon.hasAttribute("data-guessed"), name).toBe(true);
    }
  });

  it("gives every guessed name a reason to be guessed: it is a real name from the types", () => {
    expect(GUESSED_ICON_NAMES.filter((name) => !KNOWN_POS_ICONS.includes(name))).toEqual([]);
  });

  it("rejects an icon name that is not in the types", () => {
    expect(() => Reflect.set(document.createElement("s-icon"), "type", "rocket")).toThrow(RangeError);
  });

  it("sizes the icon from the size keyword, base by default", async () => {
    const base = await mountElement("s-icon", (element) => Object.assign(element, { type: "check" }));
    const large = await mountElement("s-icon", (element) => Object.assign(element, { type: "check", size: "large-100" }));
    expect(readHostStyle(base)).toContain("inline-size: var(--pos-size-icon)");
    expect(readHostStyle(large)).toContain("inline-size: var(--pos-size-icon-large-100)");
  });

  it("colours the icon from tone and colour, and lets a custom tone inherit", async () => {
    const plain = await mountElement("s-icon", (element) => Object.assign(element, { type: "check" }));
    const subdued = await mountElement("s-icon", (element) => Object.assign(element, { type: "check", color: "subdued" }));
    const critical = await mountElement("s-icon", (element) => Object.assign(element, { type: "check", tone: "critical" }));
    const custom = await mountElement("s-icon", (element) => Object.assign(element, { type: "check", tone: "custom" }));
    expect(readHostStyle(plain)).toContain("color: var(--pos-color-text)");
    expect(readHostStyle(subdued)).toContain("color: var(--pos-color-text-subdued)");
    expect(readHostStyle(critical)).toContain("color: var(--pos-color-critical-text)");
    expect(readHostStyle(custom)).toContain("color: currentColor");
  });

  it("draws nothing without a type", async () => {
    const icon = await mountElement("s-icon");
    expect(icon.shadowRoot?.querySelector(".glyph")).toBeNull();
  });
});

describe("s-image", () => {
  it("shows the placeholder when it has no source", async () => {
    const image = await mountElement("s-image");
    expect(readPlaceholder(image)?.hidden).toBe(false);
    expect(image.shadowRoot?.querySelector<HTMLElement>(".picture")?.hidden).toBe(true);
  });

  it("shows the placeholder while the source loads, then the picture once it has loaded, and the placeholder again if it fails", async () => {
    const image = await mountElement("s-image", (element) => Object.assign(element, { src: "example.png" }));
    const picture = image.shadowRoot?.querySelector<HTMLImageElement>(".picture");
    expect(picture?.getAttribute("src")).toBe("example.png");
    expect(readPlaceholder(image)?.hidden).toBe(false);
    picture?.dispatchEvent(new Event("load"));
    expect(picture?.hidden).toBe(false);
    expect(readPlaceholder(image)?.hidden).toBe(true);
    picture?.dispatchEvent(new Event("error"));
    expect(picture?.hidden).toBe(true);
    expect(readPlaceholder(image)?.hidden).toBe(false);
  });

  it("applies objectFit and the corner radii in flow-relative order", async () => {
    const image = await mountElement("s-image", (element) => Object.assign(element, { src: "example.png", objectFit: "cover", borderRadius: "base none" }));
    expect(image.shadowRoot?.querySelector<HTMLElement>(".picture")?.style.objectFit).toBe("cover");
    expect(readHostStyle(image)).toContain("border-start-start-radius: var(--pos-space-base)");
    expect(readHostStyle(image)).toContain("border-start-end-radius: 0");
  });

  it("fills the available width by default and keeps the natural size for auto", async () => {
    const fill = await mountElement("s-image");
    const auto = await mountElement("s-image", (element) => Object.assign(element, { inlineSize: "auto" }));
    expect([fill.hasAttribute("data-fill"), auto.hasAttribute("data-fill")]).toEqual([true, false]);
  });
});

describe("s-embed", () => {
  it("draws the document skeleton with the printer and takes its size from the properties", async () => {
    const embed = await mountElement("s-embed", (element) => Object.assign(element, { inlineSize: "400px", blockSize: "600px", type: "application/pdf", src: "print-preview.pdf", accessibilityLabel: "Receipt preview" }));
    expect(embed.shadowRoot?.querySelectorAll(".bar")).toHaveLength(7);
    expect(embed.shadowRoot?.querySelector(".printer svg")).not.toBeNull();
    expect(readHostStyle(embed)).toContain("inline-size: 400px");
    expect(readHostStyle(embed)).toContain("block-size: 600px");
    expect(embed.getAttribute("aria-label")).toBe("Receipt preview");
  });

  it("rejects a document type the types do not list", () => {
    expect(() => Reflect.set(document.createElement("s-embed"), "type", "image/png")).toThrow(RangeError);
  });
});

describe("s-qr-code", () => {
  it("draws the code for its content, with a quiet zone of four modules", async () => {
    const qrCode = await mountElement("s-qr-code", (element) => Object.assign(element, { content: "https://example.com/a" }));
    const svg = qrCode.shadowRoot?.querySelector("svg");
    const side = encodeQrMatrix("https://example.com/a").length + 8;
    expect(svg?.getAttribute("viewBox")).toBe(`0 0 ${side} ${side}`);
    expect(svg?.querySelector("path")?.getAttribute("d")).toBe(buildQrSvgPath("https://example.com/a").path);
  });

  it("starts every dark module at least four modules from the edge", () => {
    const { path } = buildQrSvgPath("HELLO");
    const origins = [...path.matchAll(/M(\d+) (\d+)h1v1h-1z/g)].map((match) => [Number(match[1]), Number(match[2])]);
    expect(Math.min(...origins.flat())).toBe(4);
    expect(origins).toHaveLength(HELLO_DARK_MODULE_COUNT);
  });

  it("draws the new code when the content changes, and nothing without content", async () => {
    const qrCode = await mountElement("s-qr-code", (element) => Object.assign(element, { content: "HELLO" }));
    Object.assign(qrCode, { content: "A much longer text than the first one, so that a bigger code is needed" });
    await qrCode.updateComplete;
    expect(qrCode.shadowRoot?.querySelectorAll("svg")).toHaveLength(1);
    expect(qrCode.shadowRoot?.querySelector("svg")?.getAttribute("viewBox")).not.toBe("0 0 29 29");
    const empty = await mountElement("s-qr-code");
    expect(empty.shadowRoot?.querySelector("svg")).toBeNull();
  });
});

const HELLO_DARK_MODULE_COUNT = encodeQrMatrix("HELLO").flat().filter(Boolean).length;
