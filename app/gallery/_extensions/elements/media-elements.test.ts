// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { PosElement } from "../../_pos/elements/pos-element";
import { defineExtensionElements } from "./define-extension-elements";
import type { SChatElement, SMapElement } from "./stand-in-elements";

beforeAll(() => defineExtensionElements());

afterEach(() => {
  document.body.replaceChildren();
});

async function settle(element: PosElement): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await element.updateComplete;
}

async function mount<T extends PosElement>(tag: string, props: Record<string, unknown> = {}, parent: HTMLElement = document.body, text = ""): Promise<T> {
  const element = document.createElement(tag) as T;
  Object.assign(element, props);
  element.textContent = text;
  parent.append(element);
  await element.updateComplete;
  return element;
}

function hostStyle(element: PosElement): string {
  return element.shadowRoot?.querySelectorAll("style")[1]?.textContent ?? "";
}

function query(element: PosElement, selector: string): HTMLElement {
  const found = element.shadowRoot?.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`No ${selector}`);
  return found;
}

describe("s-icon", () => {
  it("draws the Polaris outline for a name, at the size and in the tone given", async () => {
    const icon = await mount("s-icon", { type: "check-circle", size: "large", tone: "success" });
    expect(icon.shadowRoot?.querySelector("svg path")).not.toBeNull();
    expect([icon.dataset.size, icon.dataset.tone]).toEqual(["large", "success"]);
    expect(icon.hasAttribute("data-approximate")).toBe(false);
  });

  it("marks a filled name as approximate, and a name with no outline as missing, with a dashed box that carries the name", async () => {
    const filled = await mount("s-icon", { type: "info-filled" });
    expect(filled.hasAttribute("data-approximate")).toBe(true);
    expect(filled.shadowRoot?.querySelector("svg")).not.toBeNull();
    const missing = await mount("s-icon", { type: "truck" });
    expect(missing.hasAttribute("data-missing-drawing")).toBe(true);
    expect(query(missing, ".stand-in").title).toBe("truck");
  });

  it("draws nothing for an empty type, and redraws when the type changes", async () => {
    const icon = await mount("s-icon", { type: "" });
    expect(icon.shadowRoot?.querySelector("svg, .stand-in")).toBeNull();
    Reflect.set(icon, "type", "cart");
    await icon.updateComplete;
    expect(icon.shadowRoot?.querySelectorAll("svg").length).toBe(1);
  });

  it("rejects a name that the package does not list", () => {
    expect(() => Reflect.set(document.createElement("s-icon"), "type", "not-an-icon")).toThrow(RangeError);
  });

  it("is hidden from screen readers", async () => {
    expect((await mount("s-icon", { type: "cart" })).getAttribute("aria-hidden")).toBe("true");
  });
});

describe("s-image and s-product-thumbnail", () => {
  it("shows the placeholder until the picture loads, and again if it fails", async () => {
    const image = await mount("s-image", { src: "https://example.test/a.png", alt: "A mug" });
    const picture = query(image, ".picture") as HTMLImageElement;
    expect([picture.hidden, query(image, ".placeholder").hidden]).toEqual([true, false]);
    picture.dispatchEvent(new Event("load"));
    expect([picture.hidden, query(image, ".placeholder").hidden]).toEqual([false, true]);
    picture.dispatchEvent(new Event("error"));
    expect([picture.hidden, query(image, ".placeholder").hidden]).toEqual([true, false]);
  });

  it("passes srcSet, sizes, alt and loading to the picture, and names the image for screen readers", async () => {
    const image = await mount("s-image", { src: "a.png", srcSet: "a.png 1x, b.png 2x", sizes: "50vw", alt: "A mug", loading: "lazy" });
    const picture = query(image, ".picture") as HTMLImageElement;
    expect([picture.getAttribute("srcset"), picture.getAttribute("sizes"), picture.alt, picture.loading]).toEqual(["a.png 1x, b.png 2x", "50vw", "A mug", "lazy"]);
    expect([image.getAttribute("role"), image.getAttribute("aria-label")]).toEqual(["img", "A mug"]);
  });

  it("hides a decorative image from screen readers", async () => {
    const image = await mount("s-image", { src: "a.png", alt: "A mug", accessibilityRole: "none" });
    expect([image.getAttribute("role"), image.hasAttribute("aria-label")]).toEqual(["presentation", false]);
  });

  it("applies the border, radius, aspect ratio, object fit and inline size", async () => {
    const image = await mount("s-image", { border: "base", borderRadius: "large", aspectRatio: "16 / 9", objectFit: "cover", inlineSize: "auto" });
    expect(hostStyle(image)).toContain("border-start-start-radius: var(--ext-radius-large)");
    expect(hostStyle(image)).toContain("aspect-ratio: 16 / 9");
    expect([image.dataset.fit, image.dataset.inlineSize]).toEqual(["cover", "auto"]);
  });

  it("draws a thumbnail at its size with the quantity badge, and no badge without a quantity", async () => {
    const thumbnail = await mount("s-product-thumbnail", { src: "a.png", alt: "A mug", size: "small", totalItems: 3 });
    expect(thumbnail.dataset.size).toBe("small");
    expect(query(thumbnail, ".count").textContent).toBe("3");
    expect(thumbnail.getAttribute("aria-label")).toBe("A mug, quantity 3");
    const plain = await mount("s-product-thumbnail", { alt: "A mug" });
    expect(query(plain, ".count").hidden).toBe(true);
  });
});

describe("s-image-group", () => {
  async function mountGroup(imageCount: number, totalItems?: number): Promise<PosElement> {
    const group = document.createElement("s-image-group") as PosElement;
    if (totalItems !== undefined) Object.assign(group, { totalItems });
    for (let index = 0; index < imageCount; index += 1) {
      const image = document.createElement("s-image");
      image.id = `image-${index}`;
      group.append(image);
    }
    document.body.append(group);
    await group.updateComplete;
    return group;
  }

  it("shows every image and no count when all fit", async () => {
    const group = await mountGroup(3, 3);
    expect(group.querySelectorAll("[slot=overflow]").length).toBe(0);
    expect(query(group, ".more").hidden).toBe(true);
  });

  it("shows three images and the number left when more are meant than fit", async () => {
    const group = await mountGroup(4, 9);
    expect(Array.from(group.querySelectorAll("[slot=overflow]")).map((image) => image.id)).toEqual(["image-3"]);
    expect(query(group, ".more").textContent).toBe("+6");
  });

  it("counts the images it has when totalItems is smaller", async () => {
    const group = await mountGroup(6, 2);
    expect(query(group, ".more").textContent).toBe("+3");
  });

  it("brings an image back when totalItems drops", async () => {
    const group = await mountGroup(4, 9);
    Reflect.set(group, "totalItems", 4);
    await group.updateComplete;
    expect(group.querySelectorAll("[slot=overflow]").length).toBe(0);
  });
});

describe("s-payment-icon", () => {
  it("names the brand in a labelled stand-in, since no brand artwork is drawn, with the initials of a long name", async () => {
    const icon = await mount("s-payment-icon", { type: "american_express" });
    expect(query(icon, ".name").textContent).toBe("ae");
    expect(icon.title).toBe("american express");
    expect((await mount("s-payment-icon", { type: "visa" })).shadowRoot?.querySelector(".name")?.textContent).toBe("visa");
    expect([icon.getAttribute("role"), icon.getAttribute("aria-label"), icon.hasAttribute("data-stand-in")]).toEqual(["img", "american_express", true]);
  });

  it("uses the accessibility label when there is one", async () => {
    expect((await mount("s-payment-icon", { type: "visa", accessibilityLabel: "Visa card" })).getAttribute("aria-label")).toBe("Visa card");
  });
});

describe("s-qr-code", () => {
  it("draws a real code from the content", async () => {
    const code = await mount("s-qr-code", { content: "https://example.test/order/1234" });
    const path = code.shadowRoot?.querySelector("svg path")?.getAttribute("d") ?? "";
    expect(path.length).toBeGreaterThan(200);
    expect(code.getAttribute("aria-label")).toBe("QR code");
    expect(query(code, ".failed").hidden).toBe(true);
  });

  it("draws a different code for different content", async () => {
    const first = await mount("s-qr-code", { content: "one" });
    const second = await mount("s-qr-code", { content: "two" });
    expect(first.shadowRoot?.querySelector("path")?.getAttribute("d")).not.toBe(second.shadowRoot?.querySelector("path")?.getAttribute("d"));
  });

  it("fires error once, and says so, when the content cannot be drawn", async () => {
    const code = document.createElement("s-qr-code") as PosElement;
    const errors = vi.fn();
    code.addEventListener("error", errors);
    document.body.append(code);
    await code.updateComplete;
    expect(errors).toHaveBeenCalledTimes(1);
    expect(query(code, ".failed").hidden).toBe(false);
    Reflect.set(code, "content", "x".repeat(5000));
    await code.updateComplete;
    expect(errors).toHaveBeenCalledTimes(2);
    Reflect.set(code, "accessibilityLabel", "Order QR");
    await code.updateComplete;
    expect(errors).toHaveBeenCalledTimes(2);
  });

  it("applies size, border and the centre logo", async () => {
    const code = await mount("s-qr-code", { content: "hello", size: "fill", border: "none", logo: "https://example.test/logo.png", accessibilityLabel: "Order QR" });
    expect([code.dataset.size, code.dataset.border, code.getAttribute("aria-label")]).toEqual(["fill", "none", "Order QR"]);
    const logo = query(code, ".logo") as HTMLImageElement;
    expect([logo.hidden, logo.getAttribute("src")]).toEqual([false, "https://example.test/logo.png"]);
  });
});

describe("s-map and s-map-marker", () => {
  const BOX = { left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0, toJSON: () => ({}) };

  async function mountMap(props: Record<string, unknown> = {}): Promise<SMapElement> {
    const map = document.createElement("s-map") as SMapElement;
    Object.assign(map, { latitude: 48.8566, longitude: 2.3522, zoom: 12, ...props });
    map.getBoundingClientRect = () => BOX;
    document.body.append(map);
    await map.updateComplete;
    return map;
  }

  it("says that it is a stand-in and loads nothing", async () => {
    const map = await mountMap({ apiKey: "never-used" });
    expect(query(map, ".label").textContent).toContain("Map stand-in");
    expect(map.shadowRoot?.querySelector("img, iframe, script")).toBeNull();
    expect(map.hasAttribute("data-stand-in")).toBe(true);
  });

  it("puts a marker at its latitude and longitude, and moves it when the zoom changes", async () => {
    const map = await mountMap();
    const marker = document.createElement("s-map-marker");
    Object.assign(marker, { latitude: 48.8566, longitude: 2.3522 });
    map.append(marker);
    await settle(map);
    map.shadowRoot?.querySelector<HTMLElement>('.zoom[data-step="1"]')?.click();
    await map.updateComplete;
    expect([marker.style.left, marker.style.top]).toEqual(["200px", "150px"]);
    const east = document.createElement("s-map-marker");
    Object.assign(east, { latitude: 48.8566, longitude: 2.3622 });
    map.append(east);
    await settle(map);
    const atZoom13 = Number.parseFloat(east.style.left) - 200;
    map.shadowRoot?.querySelector<HTMLElement>('.zoom[data-step="-1"]')?.click();
    await map.updateComplete;
    expect(atZoom13 / (Number.parseFloat(east.style.left) - 200)).toBeCloseTo(2, 3);
  });

  it("zooms with the buttons, fires viewchange and boundschange, and stops at minZoom and maxZoom", async () => {
    const map = await mountMap({ zoom: 5, minZoom: 4, maxZoom: 6 });
    const seen: string[] = [];
    map.addEventListener("viewchange", (event) => seen.push(`view:${Reflect.get(event, "zoom")}`));
    map.addEventListener("boundschange", (event) => seen.push(`bounds:${Object.keys(Reflect.get(event, "bounds")).join(",")}`));
    const zoomIn = map.shadowRoot?.querySelector<HTMLButtonElement>('.zoom[data-step="1"]');
    zoomIn?.click();
    await map.updateComplete;
    expect(seen).toEqual(["view:6", "bounds:northEast,southWest"]);
    expect(zoomIn?.disabled).toBe(true);
    zoomIn?.click();
    expect(seen.length).toBe(2);
    expect(map.zoomLevel).toBe(6);
  });

  it("follows the zoom property when the app changes it", async () => {
    const map = await mountMap({ zoom: 5 });
    Reflect.set(map, "zoom", 9);
    await map.updateComplete;
    expect(map.zoomLevel).toBe(9);
  });

  it("puts the clicked location on the click and double click events, and zooms in on a double click", async () => {
    const map = await mountMap();
    const locations: unknown[] = [];
    map.addEventListener("click", (event) => locations.push(Reflect.get(event, "location")));
    map.dispatchEvent(new MouseEvent("click", { clientX: 200, clientY: 150, bubbles: true }));
    const location = locations[0] as { latitude: number; longitude: number };
    expect(location.latitude).toBeCloseTo(48.8566, 4);
    expect(location.longitude).toBeCloseTo(2.3522, 4);
    map.dispatchEvent(new MouseEvent("dblclick", { clientX: 200, clientY: 150, bubbles: true }));
    expect(map.zoomLevel).toBe(13);
  });

  it("does not report a press on a marker as a press on the map", async () => {
    const map = await mountMap();
    const marker = document.createElement("s-map-marker");
    map.append(marker);
    await map.updateComplete;
    const onMapClick = vi.fn();
    map.addEventListener("click", (event) => onMapClick(Reflect.get(event, "location")));
    marker.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 10, clientY: 10 }));
    expect(onMapClick).toHaveBeenCalledWith(undefined);
  });

  it("opens the popover a marker points at, from the marker", async () => {
    const map = await mountMap();
    const popover = document.createElement("s-popover");
    popover.id = "store";
    document.body.append(popover);
    const marker = document.createElement("s-map-marker") as PosElement;
    Object.assign(marker, { commandFor: "store", command: "--show", latitude: 1, longitude: 1, accessibilityLabel: "Main store" });
    map.append(marker);
    await marker.updateComplete;
    marker.click();
    expect(popover.hasAttribute("data-open")).toBe(true);
    expect(query(marker, ".pin").getAttribute("aria-label")).toBe("Main store");
  });
});

describe("s-chat", () => {
  it("is a labelled stand-in with the sizes given in pixels", async () => {
    const chat = await mount<SChatElement>("s-chat", { inlineSize: "280px", blockSize: "360px" });
    expect(query(chat, ".note").textContent).toContain("Chat stand-in");
    expect(hostStyle(chat)).toContain("inline-size: 280px");
    expect(hostStyle(chat)).toContain("block-size: 360px");
  });

  it("ignores a size that is not in pixels", async () => {
    const chat = await mount<SChatElement>("s-chat", { inlineSize: "50%" });
    expect(hostStyle(chat)).not.toContain("inline-size");
  });

  it("fires ready once after it is added", async () => {
    const ready = vi.fn();
    const chat = document.createElement("s-chat");
    chat.addEventListener("ready", ready);
    document.body.append(chat);
    await new Promise((resolve) => setTimeout(resolve, 0));
    chat.remove();
    document.body.append(chat);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(ready).toHaveBeenCalledTimes(1);
  });

  it("records what an extension posts through contentWindow and shows the count", async () => {
    const chat = await mount<SChatElement>("s-chat");
    chat.contentWindow.postMessage({ type: "order", id: 42 });
    chat.contentWindow.postMessage("hello");
    await chat.updateComplete;
    expect(chat.postedMessages).toEqual([{ type: "order", id: 42 }, "hello"]);
    expect(query(chat, ".note").textContent).toContain("Messages posted to it: 2");
  });
});
