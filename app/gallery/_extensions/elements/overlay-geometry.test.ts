// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { collectTabbables, isComposedDescendant, readWrappedFocusTarget } from "./focus-order";
import { projectToWorld, readPointAt, readViewOffset, unprojectFromWorld } from "./map-projection";
import { placeBesideTrigger } from "./overlay-placement";
import { createPolarisIcon, readPolarisIcon } from "./polaris-icon";

const VIEWPORT = { width: 800, height: 600 };
const PANEL = { width: 200, height: 100 };

describe("placeBesideTrigger", () => {
  it("puts a panel below its trigger, left edges together, when it fits", () => {
    const placement = placeBesideTrigger({ left: 40, top: 20, width: 80, height: 40 }, PANEL, VIEWPORT, { alignment: "start", prefer: "below" });
    expect(placement).toEqual({ side: "below", left: 40, top: 60 });
  });

  it("goes above when the trigger is near the bottom and there is more room above", () => {
    const placement = placeBesideTrigger({ left: 40, top: 540, width: 80, height: 40 }, PANEL, VIEWPORT, { alignment: "start", prefer: "below" });
    expect(placement).toEqual({ side: "above", left: 40, bottom: 60 });
  });

  it("stays below when neither side fits but below has more room", () => {
    const placement = placeBesideTrigger({ left: 0, top: 100, width: 80, height: 40 }, { width: 200, height: 900 }, VIEWPORT, { alignment: "start", prefer: "below" });
    expect(placement.side).toBe("below");
  });

  it("centres a tooltip over its trigger and prefers above", () => {
    const placement = placeBesideTrigger({ left: 300, top: 200, width: 80, height: 40 }, { width: 100, height: 30 }, VIEWPORT, { alignment: "center", prefer: "above" });
    expect(placement).toEqual({ side: "above", left: 290, bottom: 400 });
  });

  it("moves a tooltip below its trigger when there is no room above", () => {
    const placement = placeBesideTrigger({ left: 300, top: 4, width: 80, height: 40 }, { width: 100, height: 30 }, VIEWPORT, { alignment: "center", prefer: "above" });
    expect(placement.side).toBe("below");
  });

  it("keeps a panel inside the left and right edges", () => {
    const right = placeBesideTrigger({ left: 760, top: 20, width: 40, height: 40 }, PANEL, VIEWPORT, { alignment: "start", prefer: "below" });
    const left = placeBesideTrigger({ left: 4, top: 20, width: 20, height: 40 }, { width: 100, height: 30 }, VIEWPORT, { alignment: "center", prefer: "below" });
    expect([right.left, left.left]).toEqual([600, 0]);
  });

  it("puts a panel wider than the viewport at the left edge", () => {
    const placement = placeBesideTrigger({ left: 100, top: 20, width: 40, height: 40 }, { width: 900, height: 50 }, VIEWPORT, { alignment: "start", prefer: "below" });
    expect(placement.left).toBe(0);
  });
});

describe("readWrappedFocusTarget", () => {
  const [first, middle, last] = ["a", "b", "c"].map((id) => Object.assign(document.createElement("button"), { id }));

  it("wraps forward from the last control and backward from the first", () => {
    const controls = [first, middle, last];
    expect(readWrappedFocusTarget(controls, last, false)).toBe(first);
    expect(readWrappedFocusTarget(controls, first, true)).toBe(last);
  });

  it("leaves the middle to the browser", () => {
    const controls = [first, middle, last];
    expect(readWrappedFocusTarget(controls, middle, false)).toBeUndefined();
    expect(readWrappedFocusTarget(controls, middle, true)).toBeUndefined();
  });

  it("brings focus that sits outside back to the first control, or the last one going backward", () => {
    const controls = [first, middle, last];
    expect(readWrappedFocusTarget(controls, null, false)).toBe(first);
    expect(readWrappedFocusTarget(controls, null, true)).toBe(last);
  });

  it("returns nothing when there is no control", () => {
    expect(readWrappedFocusTarget([], null, false)).toBeUndefined();
  });
});

describe("collectTabbables", () => {
  it("finds controls through slots and shadow roots, and skips hidden, disabled and closed overlay content", () => {
    const host = document.createElement("div");
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = '<button id="own"></button><slot></slot><button id="gone" hidden></button>';
    host.innerHTML = '<button id="slotted"></button><button id="off" disabled></button><span tabindex="-1"></span><a href="/x" id="link"></a><div data-overlay><button id="inside-closed"></button></div>';
    document.body.append(host);
    expect(collectTabbables(host).map((element) => element.id)).toEqual(["slotted", "link"]);
    expect(collectTabbables(shadow).map((element) => element.id)).toEqual(["own", "slotted", "link"]);
    host.remove();
  });
});

describe("isComposedDescendant", () => {
  it("counts the host of a shadow root as the parent of what is inside it", () => {
    const host = document.createElement("div");
    const inner = document.createElement("button");
    host.attachShadow({ mode: "open" }).append(inner);
    expect([isComposedDescendant(host, inner), isComposedDescendant(inner, host), isComposedDescendant(host, null)]).toEqual([true, false, false]);
  });
});

describe("the map projection", () => {
  const VIEW = { width: 400, height: 300 };
  const PARIS = { latitude: 48.8566, longitude: 2.3522 };

  it("puts the centre in the middle of the view", () => {
    expect(readViewOffset(PARIS, PARIS, 12, VIEW)).toEqual({ x: 200, y: 150 });
  });

  it("places a point east and north of the centre to the right and above it", () => {
    const offset = readViewOffset({ latitude: PARIS.latitude + 0.01, longitude: PARIS.longitude + 0.01 }, PARIS, 12, VIEW);
    expect(offset.x).toBeGreaterThan(200);
    expect(offset.y).toBeLessThan(150);
  });

  it("doubles the distance from the centre with each zoom level", () => {
    const point = { latitude: PARIS.latitude, longitude: PARIS.longitude + 0.01 };
    const near = readViewOffset(point, PARIS, 12, VIEW).x - 200;
    const far = readViewOffset(point, PARIS, 13, VIEW).x - 200;
    expect(far / near).toBeCloseTo(2, 5);
  });

  it("turns a pixel back into the point that was drawn there", () => {
    const point = { latitude: 48.87, longitude: 2.37 };
    const offset = readViewOffset(point, PARIS, 12, VIEW);
    const back = readPointAt(offset, PARIS, 12, VIEW);
    expect(back.latitude).toBeCloseTo(point.latitude, 6);
    expect(back.longitude).toBeCloseTo(point.longitude, 6);
  });

  it("puts the equator and the meridian in the middle of the world", () => {
    expect(projectToWorld({ latitude: 0, longitude: 0 }, 0)).toEqual({ x: 128, y: 128 });
    const origin = unprojectFromWorld({ x: 128, y: 128 }, 0);
    expect([Math.round(origin.latitude), Math.round(origin.longitude)]).toEqual([0, 0]);
  });

  it("keeps a point at the pole inside the world", () => {
    const pole = projectToWorld({ latitude: 90, longitude: 0 }, 0);
    expect(Number.isFinite(pole.y)).toBe(true);
  });
});

describe("the Polaris icon source", () => {
  it("returns the exact outline for a name Polaris has", () => {
    expect(readPolarisIcon("x")?.isExact).toBe(true);
  });

  it("borrows the outline for a filled name and a half star, and says it is not exact", () => {
    expect(readPolarisIcon("info-filled")).toMatchObject({ isExact: false });
    expect(readPolarisIcon("star-half")).toMatchObject({ isExact: false });
  });

  it("returns nothing for a name with no close outline", () => {
    expect(readPolarisIcon("truck")).toBeUndefined();
    expect(createPolarisIcon("truck")).toBeUndefined();
  });

  it("builds an svg that is hidden from screen readers", () => {
    const svg = createPolarisIcon("check");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 20 20");
    expect(svg?.querySelector("path")).not.toBeNull();
  });
});
