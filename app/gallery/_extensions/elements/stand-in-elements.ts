import { runCommand } from "../../_pos/elements/command-target";
import { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createElementWith, createSlot, queryRequired } from "../../_pos/elements/shadow-dom";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { readPointAt, readViewOffset, type GeoPoint } from "./map-projection";
import { CHAT_SPEC, MAP_MARKER_SPEC, MAP_SPEC } from "./media-specs";
import { createPolarisIcon } from "./polaris-icon";
import { createResponsiveStyle } from "./responsive-style";

const DEFAULT_ZOOM = 12;
const DEFAULT_MIN_ZOOM = 0;
const DEFAULT_MAX_ZOOM = 18;
const MAP_LABEL = "Map stand-in. No map is drawn and nothing is fetched.";
const CHAT_LABEL = "Chat stand-in. The app's own chat window shows here.";

function readNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

const MAP_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { position: relative; display: block; box-sizing: border-box; overflow: hidden; inline-size: 100%; block-size: var(--ext-size-map-height); border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-base); background-color: var(--ext-color-stand-in-fill); background-image: linear-gradient(var(--ext-color-stand-in-line) var(--ext-size-border-base), transparent var(--ext-size-border-base)), linear-gradient(90deg, var(--ext-color-stand-in-line) var(--ext-size-border-base), transparent var(--ext-size-border-base)); background-size: var(--ext-size-map-grid) var(--ext-size-map-grid); }
  .label { position: absolute; inset-block-end: var(--ext-space-small-300); inset-inline-start: var(--ext-space-small-300); max-inline-size: calc(100% - var(--ext-space-base)); padding: var(--ext-space-small-400) var(--ext-space-small-200); border-radius: var(--ext-radius-small); background: var(--ext-color-surface); color: var(--ext-color-text-subdued); font-size: var(--ext-font-size-small); }
  .controls { position: absolute; inset-block-start: var(--ext-space-small-200); inset-inline-end: var(--ext-space-small-200); display: flex; flex-direction: column; gap: var(--ext-space-small-400); }
  .zoom { inline-size: var(--ext-size-map-control); block-size: var(--ext-size-map-control); border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-small); background: var(--ext-color-surface); color: var(--ext-color-text); font: inherit; cursor: pointer; }
  .zoom:disabled { opacity: var(--ext-state-disabled-opacity); cursor: default; }
  .zoom:focus-visible { outline: var(--ext-state-focus-width) solid var(--ext-color-action); }
`;

/**
 * A labelled stand-in for a map. It draws a plain grid, places each `s-map-marker` where its latitude and longitude fall in
 * a Web Mercator view of the given centre and zoom, and fires `click`, `dblclick`, `viewchange` and `boundschange`. It never loads a map or a tile.
 */
export class SMapElement extends ExtensionElement {
  static readonly spec = MAP_SPEC;
  static readonly styles = MAP_STYLES;

  #zoom = DEFAULT_ZOOM;
  #lastZoomProp: number | undefined;
  #resizeObserver: ResizeObserver | undefined;

  get zoomLevel(): number {
    return this.#zoom;
  }

  connectedCallback(): void {
    super.connectedCallback();
    if (typeof ResizeObserver !== "function") return;
    this.#resizeObserver = new ResizeObserver(() => this.requestUpdate());
    this.#resizeObserver.observe(this);
  }

  disconnectedCallback(): void {
    this.#resizeObserver?.disconnect();
  }

  protected buildContent(root: ShadowRoot): void {
    const zoomIn = this.createZoomButton("+", "Zoom in", 1);
    const zoomOut = this.createZoomButton("−", "Zoom out", -1);
    const slot = createSlot();
    slot.addEventListener("slotchange", () => this.requestUpdate());
    const label = createElementWith("div", "label");
    label.textContent = MAP_LABEL;
    root.append(createResponsiveStyle(), slot, createElementWith("div", "controls", zoomIn, zoomOut), label);
    this.addEventListener("click", (event) => this.reportPointer(event, "click"));
    this.addEventListener("dblclick", (event) => this.reportPointer(event, "dblclick"));
  }

  protected describeHost(): string[] {
    return this.layoutHost("box");
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const zoomProp = readNumber(this.getPropValue("zoom"));
    if (zoomProp !== undefined && zoomProp !== this.#lastZoomProp) {
      this.#lastZoomProp = zoomProp;
      this.#zoom = this.clampZoom(zoomProp);
    }
    this.#zoom = this.clampZoom(this.#zoom);
    this.setAttribute("role", "group");
    this.setAttribute("data-stand-in", "");
    const label = readText(this.getPropValue("accessibilityLabel"));
    if (label === undefined) this.removeAttribute("aria-label");
    else this.setAttribute("aria-label", label);
    queryRequired<HTMLButtonElement>(root, ".zoom[data-step=\"1\"]").disabled = this.#zoom >= this.readMaxZoom();
    queryRequired<HTMLButtonElement>(root, ".zoom[data-step=\"-1\"]").disabled = this.#zoom <= this.readMinZoom();
    this.placeMarkers();
  }

  private readMinZoom(): number {
    return readNumber(this.getPropValue("minZoom")) ?? DEFAULT_MIN_ZOOM;
  }

  private readMaxZoom(): number {
    return readNumber(this.getPropValue("maxZoom")) ?? DEFAULT_MAX_ZOOM;
  }

  private clampZoom(zoom: number): number {
    return Math.max(this.readMinZoom(), Math.min(this.readMaxZoom(), zoom));
  }

  private readCenter(): GeoPoint {
    return { latitude: readNumber(this.getPropValue("latitude")) ?? 0, longitude: readNumber(this.getPropValue("longitude")) ?? 0 };
  }

  private readView(): { readonly width: number; readonly height: number } {
    const box = this.getBoundingClientRect();
    return { width: box.width, height: box.height };
  }

  private createZoomButton(text: string, label: string, step: number): HTMLButtonElement {
    const button = document.createElement("button");
    button.className = "zoom";
    button.type = "button";
    button.textContent = text;
    button.setAttribute("aria-label", label);
    button.dataset.step = String(step);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      this.zoomBy(step);
    });
    return button;
  }

  private zoomBy(step: number): void {
    const next = this.clampZoom(this.#zoom + step);
    if (next === this.#zoom) return;
    this.#zoom = next;
    this.reportView();
    this.requestUpdate();
  }

  private reportView(): void {
    const view = this.readView();
    const center = this.readCenter();
    const northEast = readPointAt({ x: view.width, y: 0 }, center, this.#zoom, view);
    const southWest = readPointAt({ x: 0, y: view.height }, center, this.#zoom, view);
    this.dispatchEvent(Object.assign(new Event("viewchange"), { location: center, zoom: this.#zoom }));
    this.dispatchEvent(Object.assign(new Event("boundschange"), { bounds: { northEast, southWest } }));
  }

  // A press on a marker belongs to the marker, so only presses on the map itself get a location. The location goes
  // on the browser's own event, because a listener on the map has to receive that event and a second `click` would loop.
  private reportPointer(event: MouseEvent, name: "click" | "dblclick"): void {
    if (event.target !== this) return;
    const box = this.getBoundingClientRect();
    const location = readPointAt({ x: event.clientX - box.left, y: event.clientY - box.top }, this.readCenter(), this.#zoom, this.readView());
    Object.assign(event, { location });
    if (name === "dblclick") this.zoomBy(1);
  }

  private placeMarkers(): void {
    const view = this.readView();
    for (const marker of this.querySelectorAll(":scope > s-map-marker")) {
      const latitude = readNumber(Reflect.get(marker, "latitude"));
      const longitude = readNumber(Reflect.get(marker, "longitude"));
      if (!(marker instanceof HTMLElement) || latitude === undefined || longitude === undefined) continue;
      const offset = readViewOffset({ latitude, longitude }, this.readCenter(), this.#zoom, view);
      marker.style.left = `${offset.x}px`;
      marker.style.top = `${offset.y}px`;
    }
  }
}

const MARKER_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { position: absolute; z-index: 1; display: block; transform: translate(-50%, -100%); }
  .pin { display: grid; place-items: center; box-sizing: border-box; min-inline-size: var(--ext-size-map-marker); min-block-size: var(--ext-size-map-marker); margin: 0; padding: 0; border: 0; background: none; color: var(--ext-color-critical); cursor: pointer; }
  .pin:focus-visible { outline: var(--ext-state-focus-width) solid var(--ext-color-action); border-radius: var(--ext-radius-small); }
  .default-pin svg { inline-size: var(--ext-size-map-marker); block-size: var(--ext-size-map-marker); fill: currentColor; }
`;

/** A pin on an `s-map`. Its `graphic` slot replaces the default pin. A press runs `command` on `commandFor`, so a pin can open a popover or a modal. */
export class SMapMarkerElement extends ExtensionElement {
  static readonly spec = MAP_MARKER_SPEC;
  static readonly styles = MARKER_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const defaultPin = createElementWith("span", "default-pin");
    const icon = createPolarisIcon("location");
    if (icon) defaultPin.append(icon);
    const graphic = createSlot("graphic");
    graphic.append(defaultPin);
    const pin = createElementWith("button", "pin", graphic);
    pin.setAttribute("type", "button");
    root.append(createResponsiveStyle(), pin);
    this.addEventListener("click", () => this.activate());
  }

  protected describeHost(): string[] {
    return this.layoutHost("box");
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.applyControl(queryRequired(root, ".pin"));
  }

  private activate(): void {
    const commandFor = readText(this.getPropValue("commandFor"));
    if (commandFor) runCommand(this, String(this.getPropValue("command") ?? "--auto"), commandFor);
  }
}

const CHAT_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: flex; flex-direction: column; box-sizing: border-box; overflow: hidden; inline-size: var(--ext-size-chat-width); max-inline-size: 100%; block-size: var(--ext-size-chat-height); border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-large); background: var(--ext-color-surface); box-shadow: 0 var(--ext-space-small-300) var(--ext-space-large) var(--ext-color-overlay-shadow); }
  .bar { padding: var(--ext-space-small-100) var(--ext-space-base); background: var(--ext-color-action); color: var(--ext-color-on-action); font-weight: var(--ext-font-weight-strong); }
  .thread { display: flex; flex: 1; flex-direction: column; justify-content: flex-end; gap: var(--ext-space-small-200); min-block-size: 0; padding: var(--ext-space-base); }
  .bubble { align-self: flex-start; max-inline-size: 80%; padding: var(--ext-space-small-200) var(--ext-space-small-100); border-radius: var(--ext-radius-large); background: var(--ext-color-stand-in-fill); }
  .bubble.mine { align-self: flex-end; background: var(--ext-color-secondary-fill); }
  .note { padding: var(--ext-space-small-200) var(--ext-space-base); border-block-start: var(--ext-size-border-base) solid var(--ext-color-border); color: var(--ext-color-text-subdued); font-size: var(--ext-font-size-small); }
`;

function readPixelLength(value: unknown): string | undefined {
  return typeof value === "string" && /^(?:0|\d+(?:\.\d+)?px)$/.test(value) ? value : undefined;
}

/**
 * A labelled stand-in for a chat window. The real one is the app's own page in an iframe, which the preview does not load.
 * `contentWindow.postMessage` records what an extension sends, and `ready` fires once after the element is added.
 */
export class SChatElement extends ExtensionElement {
  static readonly spec = CHAT_SPEC;
  static readonly styles = CHAT_STYLES;

  #postedMessages: unknown[] = [];
  #isReadyFired = false;

  /** What the extension passed to `contentWindow.postMessage`, oldest first. */
  get postedMessages(): readonly unknown[] {
    return this.#postedMessages;
  }

  get contentWindow(): { postMessage(message: unknown): void } {
    return { postMessage: (message) => this.recordMessage(message) };
  }

  connectedCallback(): void {
    super.connectedCallback();
    if (this.#isReadyFired) return;
    this.#isReadyFired = true;
    setTimeout(() => this.dispatchEvent(new Event("ready")), 0);
  }

  protected buildContent(root: ShadowRoot): void {
    const title = createElementWith("div", "bar");
    title.textContent = "Chat";
    const thread = createElementWith("div", "thread", this.createBubble("Hi, how can we help?", false), this.createBubble("Where is my order?", true));
    const note = createElementWith("div", "note");
    note.textContent = CHAT_LABEL;
    root.append(createResponsiveStyle(), title, thread, note);
  }

  protected describeHost(): string[] {
    const width = readPixelLength(this.getPropValue("inlineSize"));
    const height = readPixelLength(this.getPropValue("blockSize"));
    return [...(width ? [`inline-size: ${width}`] : []), ...(height ? [`block-size: ${height}`] : [])];
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.setAttribute("role", "region");
    this.setAttribute("data-stand-in", "");
    const label = readText(this.getPropValue("accessibilityLabel"));
    this.setAttribute("aria-label", label ?? "Chat");
    queryRequired(root, ".note").textContent = `${CHAT_LABEL} Messages posted to it: ${this.#postedMessages.length}.`;
  }

  private createBubble(text: string, isMine: boolean): HTMLElement {
    const bubble = createElementWith("div", isMine ? "bubble mine" : "bubble");
    bubble.textContent = text;
    return bubble;
  }

  private recordMessage(message: unknown): void {
    this.#postedMessages = [...this.#postedMessages, message];
    this.requestUpdate();
  }
}

export const STAND_IN_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SMapElement, SMapMarkerElement, SChatElement];
