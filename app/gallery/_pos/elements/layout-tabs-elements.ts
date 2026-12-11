import type { ElementSpec } from "./element-spec";
import { PosElement } from "./pos-element";
import { ID_PROP } from "./shared-specs";

const PANEL_SELECTOR = "s-tab-panel";
const ARROW_STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };

function listEnabledTabs(tabs: STabElement[]): STabElement[] {
  return tabs.filter((tab) => tab.disabled !== true);
}

export class STabsElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-tabs",
    props: { value: { type: "string" }, defaultValue: { type: "string" }, disabled: { type: "boolean" } },
    events: ["change"],
    slots: [],
  };

  declare value: string | undefined;
  declare defaultValue: string | undefined;
  declare disabled: boolean | undefined;

  connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("click", this.#onClick);
    this.addEventListener("keydown", this.#onKeyDown);
  }

  protected buildContent(root: ShadowRoot): void {
    super.buildContent(root);
    root.querySelector("slot")?.addEventListener("slotchange", () => this.requestUpdate());
  }

  disconnectedCallback(): void {
    this.removeEventListener("click", this.#onClick);
    this.removeEventListener("keydown", this.#onKeyDown);
  }

  protected renderContent(): void {
    const tabs = this.#listTabs();
    const selected = this.#readSelectedControls(tabs);
    for (const tab of tabs) {
      const isSelected = tab.controls === selected;
      tab.setAttribute("aria-selected", String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
      tab.toggleAttribute("data-disabled", this.disabled === true || tab.disabled === true);
    }
    for (const panel of this.querySelectorAll<HTMLElement>(PANEL_SELECTOR)) {
      panel.hidden = panel.id !== selected;
    }
  }

  #listTabs(): STabElement[] {
    return [...this.querySelectorAll("s-tab")].filter((tab) => tab instanceof STabElement);
  }

  // The value wins, then the default, then the first tab that can be chosen.
  #readSelectedControls(tabs: STabElement[]): string | undefined {
    return this.value ?? this.defaultValue ?? listEnabledTabs(tabs)[0]?.controls;
  }

  #select(tab: STabElement): void {
    if (this.disabled === true || tab.disabled === true || tab.controls === undefined) return;
    if (tab.controls === this.#readSelectedControls(this.#listTabs())) return;
    this.value = tab.controls;
    this.emit("change");
  }

  readonly #onClick = (event: Event): void => {
    const tab = event.target instanceof Element ? event.target.closest("s-tab") : null;
    if (tab instanceof STabElement && this.contains(tab)) this.#select(tab);
  };

  readonly #onKeyDown = (event: KeyboardEvent): void => {
    const step = ARROW_STEPS[event.key];
    if (step === undefined) return;
    const tabs = listEnabledTabs(this.#listTabs());
    const current = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
    const next = tabs[(current + step + tabs.length) % tabs.length];
    if (!next) return;
    event.preventDefault();
    this.#select(next);
    next.focus();
  };
}

export class STabListElement extends PosElement {
  static readonly spec: ElementSpec = { tag: "s-tab-list", props: {}, events: [], slots: [] };

  static readonly styles = `
    :host { display: flex; block-size: var(--pos-size-tabs-height); padding: var(--pos-size-tabs-inset) !important; border-radius: var(--pos-size-tabs-radius); background: var(--pos-color-border); }
  `;

  connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute("role", "tablist");
  }
}

export class STabElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-tab",
    props: { controls: { type: "string" }, disabled: { type: "boolean" } },
    events: [],
    slots: [],
  };

  declare controls: string | undefined;
  declare disabled: boolean | undefined;

  static readonly styles = `
    :host { display: flex; flex: 1; align-items: center; justify-content: center; border-radius: var(--pos-size-tab-radius); font-family: var(--pos-font-family); font-size: var(--pos-font-size-body); font-weight: var(--pos-font-weight-medium); color: var(--pos-color-text-secondary); cursor: pointer; user-select: none; }
    :host([aria-selected="true"]) { background: var(--pos-color-surface); color: var(--pos-color-text); font-weight: var(--pos-font-weight-strong); }
    :host([data-disabled]) { opacity: var(--pos-state-disabled-opacity); cursor: default; }
  `;

  connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute("role", "tab");
  }
}

export class STabPanelElement extends PosElement {
  static readonly spec: ElementSpec = { tag: "s-tab-panel", props: { ...ID_PROP }, events: [], slots: [] };

  static readonly styles = ":host { padding-block-start: var(--pos-space-base) !important; font-family: var(--pos-font-family); color: var(--pos-color-text-secondary); }";

  connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute("role", "tabpanel");
  }
}
