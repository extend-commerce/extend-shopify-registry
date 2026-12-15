import type { ElementSpec, PropSpec } from "./element-spec";
import { normalizePropValue, readAttributeValue } from "./prop-values";

type PropValues = Record<string, unknown>;
type EventHandler = ((event: Event) => void) | null;
type PosElementClass = typeof PosElement;

// A `:host` rule beats the browser's own `[hidden]` rule, so hidden has to be restated.
const BASE_STYLES = ":host { display: block; box-sizing: border-box; } :host([hidden]) { display: none; } [hidden] { display: none !important; }";

const eventHandlers = new WeakMap<HTMLElement, Map<string, EventHandler>>();

function readHandlers(element: HTMLElement): Map<string, EventHandler> {
  const existing = eventHandlers.get(element);
  if (existing) return existing;
  const created = new Map<string, EventHandler>();
  eventHandlers.set(element, created);
  return created;
}

/**
 * Base of every POS element. A subclass declares a static `spec` and `styles`, and overrides
 * `describeHost` and `renderContent` when its look depends on its properties. Look values come from
 * `var(--pos-...)` only, so the tokens file stays the one place that holds them.
 */
export class PosElement extends HTMLElement {
  static readonly spec: ElementSpec;
  static readonly styles: string = "";

  readonly #values = new Map<string, unknown>();
  readonly #root: ShadowRoot;
  readonly #dynamicStyle: HTMLStyleElement;
  #isUpdateQueued = false;
  #updateComplete: Promise<void> = Promise.resolve();

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: "open" });
    const staticStyle = document.createElement("style");
    staticStyle.textContent = `${BASE_STYLES}\n${this.#elementClass.styles}`;
    this.#dynamicStyle = document.createElement("style");
    this.#root.append(staticStyle, this.#dynamicStyle);
    this.buildContent(this.#root);
    this.#adoptEarlyProperties();
  }

  static get observedAttributes(): string[] {
    return Object.entries(this.spec.props)
      .filter(([name, propSpec]) => propSpec.type !== "object" && !(name in HTMLElement.prototype))
      .map(([name]) => name.toLowerCase());
  }

  /** Defines the element once. Calling it again for the same tag, as hot reload does, changes nothing. */
  static define(this: PosElementClass): void {
    if (customElements.get(this.spec.tag)) return;
    PosElement.#defineAccessors(this);
    PosElement.#defineEventProperties(this);
    customElements.define(this.spec.tag, this);
  }

  static #defineAccessors(elementClass: PosElementClass): void {
    for (const name of Object.keys(elementClass.spec.props)) {
      // `id` and the like belong to every element already. Replacing them would break getElementById.
      // The package types list a method such as `hideOverlay` as a property, and a class or its parent defines it as a method.
      if (name in HTMLElement.prototype || name in elementClass.prototype) continue;
      Object.defineProperty(elementClass.prototype, name, {
        configurable: true,
        enumerable: true,
        get(this: PosElement) {
          return this.getPropValue(name);
        },
        set(this: PosElement, value: unknown) {
          this.setPropValue(name, value);
        },
      });
    }
  }

  // Preact reads `"onrowclick" in element` to decide that a prop named onRowClick is a listener
  // for `rowclick`. Without this property it would listen for an event called "RowClick".
  // An event the types spell in camel case, like `viewChange`, fires lowercase on the element and has an all-lowercase `onviewchange` property.
  static #defineEventProperties(elementClass: PosElementClass): void {
    for (const spelledName of elementClass.spec.events) {
      const eventName = spelledName.toLowerCase();
      const propertyName = `on${eventName}`;
      if (propertyName in HTMLElement.prototype) continue;
      Object.defineProperty(elementClass.prototype, propertyName, {
        configurable: true,
        enumerable: true,
        get(this: HTMLElement) {
          return readHandlers(this).get(eventName) ?? null;
        },
        set(this: HTMLElement, handler: EventHandler) {
          const handlers = readHandlers(this);
          if (!handlers.has(eventName)) {
            this.addEventListener(eventName, (event) => handlers.get(eventName)?.call(this, event));
          }
          handlers.set(eventName, typeof handler === "function" ? handler : null);
        },
      });
    }
  }

  /** Resolves once the pending render has run. Tests and the preview host await it. */
  get updateComplete(): Promise<void> {
    return this.#updateComplete;
  }

  connectedCallback(): void {
    this.requestUpdate();
  }

  attributeChangedCallback(attributeName: string, _previous: string | null, current: string | null): void {
    const { props } = this.#elementClass.spec;
    const propName = Object.keys(props).find((name) => name.toLowerCase() === attributeName);
    if (propName === undefined) return;
    this.setPropValue(propName, readAttributeValue(props[propName], current));
  }

  protected getPropValue(name: string): unknown {
    return this.#values.get(name) ?? this.#readPropSpec(name).default;
  }

  protected setPropValue(name: string, value: unknown): void {
    const normalized = normalizePropValue(this.#elementClass.spec.tag, name, this.#readPropSpec(name), value);
    if (normalized === undefined) this.#values.delete(name);
    else this.#values.set(name, normalized);
    this.requestUpdate();
  }

  protected getPropValues(): PropValues {
    const { props } = this.#elementClass.spec;
    return Object.fromEntries(Object.keys(props).map((name) => [name, this.getPropValue(name)]));
  }

  /** Builds the shadow DOM once. It runs inside the constructor, before the subclass's own fields exist, so it must not read them or the properties. */
  protected buildContent(root: ShadowRoot): void {
    root.append(document.createElement("slot"));
  }

  /** CSS declarations for `:host`, derived from the current properties. */
  protected describeHost(): string[] {
    return [];
  }

  /** Brings the shadow DOM in line with the current properties. */
  protected renderContent?(root: ShadowRoot): void;

  protected requestUpdate(): void {
    if (this.#isUpdateQueued) return;
    this.#isUpdateQueued = true;
    this.#updateComplete = Promise.resolve().then(() => {
      this.#isUpdateQueued = false;
      this.#update();
    });
  }

  protected emit(eventName: string, detail?: unknown): void {
    this.dispatchEvent(new CustomEvent(eventName, { detail, bubbles: true, composed: true }));
  }

  #update(): void {
    // A rule in the page's own CSS beats a `:host` rule unless the `:host` rule is important. Tailwind's reset
    // sets margin and padding on every element, so without this a padding property would do nothing.
    const declarations = this.describeHost().map((declaration) => `${declaration} !important`);
    this.#dynamicStyle.textContent = declarations.length > 0 ? `:host { ${declarations.join("; ")}; }` : "";
    this.renderContent?.(this.#root);
  }

  // TypeScript types `constructor` as Function, so reading the static spec of the subclass needs this one cast.
  get #elementClass(): PosElementClass {
    return this.constructor as PosElementClass;
  }

  #readPropSpec(name: string): PropSpec {
    const { spec } = this.#elementClass;
    const propSpec = spec.props[name];
    if (!propSpec) throw new Error(`<${spec.tag}> has no property ${name}`);
    return propSpec;
  }

  // A property set before the element was upgraded sits on the instance and shadows the accessor.
  #adoptEarlyProperties(): void {
    const target = this as unknown as PropValues;
    for (const name of Object.keys(this.#elementClass.spec.props)) {
      if (name in HTMLElement.prototype || !Object.hasOwn(target, name)) continue;
      const early = target[name];
      delete target[name];
      this.setPropValue(name, early);
    }
  }
}
