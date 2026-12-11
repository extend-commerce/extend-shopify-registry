import { APP_ICON_STYLES, APP_NAME_PLACEHOLDER, createAppIcon, createCloseGlyph } from "./app-chrome";
import type { ElementSpec } from "./element-spec";
import { PosElement } from "./pos-element";
import { countEnclosingSections } from "./layout-text-elements";
import { ID_PROP } from "./shared-specs";

/** Fired by the close control of `s-page`. The preview host listens and closes the sheet. */
export const PAGE_CLOSE_EVENT = "polish-page-close";

const CARD_STYLES = `
  :host { background: var(--pos-color-surface); border-radius: var(--pos-radius-card); box-shadow: 0 0 var(--pos-space-large) var(--pos-color-shadow); overflow: hidden; font-family: var(--pos-font-family); color: var(--pos-color-text); }
  .header { display: flex; align-items: center; gap: var(--pos-space-small); min-block-size: var(--pos-size-card-header-height); padding-inline: var(--pos-size-card-padding-inline); border-block-end: var(--pos-size-divider) solid var(--pos-color-border); }
  .title { flex: 1; margin: 0; font-size: var(--pos-font-size-body); font-weight: var(--pos-font-weight-regular); line-height: var(--pos-font-line-height); color: var(--pos-color-text-secondary); }
  .actions { display: flex; gap: var(--pos-space-small); color: var(--pos-color-link); }
  .body { padding-inline: var(--pos-size-card-padding-inline); padding-block: var(--pos-space-small-200); }
  ${APP_ICON_STYLES}
`;

function hasAssignedContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).length > 0;
}

function createSlot(name?: string): HTMLSlotElement {
  const slot = document.createElement("slot");
  if (name) slot.name = name;
  return slot;
}

function createElementWith(tagName: string, className: string, ...children: Node[]): HTMLElement {
  const element = document.createElement(tagName);
  element.className = className;
  element.append(...children);
  return element;
}

function queryRequired<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`Shadow content is missing ${selector}`);
  return found;
}

export class SSectionElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-section",
    props: { ...ID_PROP, heading: { type: "string" } },
    events: [],
    slots: ["secondary-actions"],
  };

  // Flat means no card. Shopify's heading image draws sections without a heading or a card, and its
  // other images only picture the outer card, so a section is flat when it has no header or sits inside another.
  static readonly styles = `${CARD_STYLES} :host([data-flat]) { background: none; box-shadow: none; border-radius: 0; overflow: visible; } :host([data-flat]) .body { padding-inline: 0; }`;

  protected buildContent(root: ShadowRoot): void {
    const actionsSlot = createSlot("secondary-actions");
    actionsSlot.addEventListener("slotchange", () => this.requestUpdate());
    root.append(
      createElementWith("div", "header", createElementWith("h2", "title"), createElementWith("div", "actions", actionsSlot)),
      createElementWith("div", "body", createSlot()),
    );
  }

  protected renderContent(root: ShadowRoot): void {
    const heading = this.getPropValue("heading");
    queryRequired(root, ".title").textContent = typeof heading === "string" ? heading : "";
    const hasActions = hasAssignedContent(queryRequired<HTMLSlotElement>(root, "slot[name=secondary-actions]"));
    const hasHeader = typeof heading === "string" || hasActions;
    queryRequired(root, ".header").hidden = !hasHeader;
    this.toggleAttribute("data-flat", !hasHeader || countEnclosingSections(this) > 0);
  }
}

const PAGE_STYLES = `
  :host { display: flex; flex-direction: column; block-size: 100%; min-block-size: 0; background: var(--pos-color-surface); color: var(--pos-color-text); font-family: var(--pos-font-family); }
  .header { display: flex; align-items: center; gap: var(--pos-space-base); min-block-size: var(--pos-size-page-header-height); padding-inline: var(--pos-size-card-padding-inline); border-block-end: var(--pos-size-divider) solid var(--pos-color-border); flex-shrink: 0; }
  .close { display: grid; place-items: center; padding: 0; border: 0; background: none; color: inherit; cursor: pointer; }
  .close svg { inline-size: var(--pos-size-icon); block-size: var(--pos-size-icon); }
  .titles { flex: 1; min-inline-size: 0; }
  .title { margin: 0; font-size: var(--pos-font-size-body); font-weight: var(--pos-font-weight-medium); line-height: var(--pos-font-line-height); }
  .subtitle { font-size: var(--pos-font-size-small); color: var(--pos-color-text-secondary); }
  .actions { display: flex; align-items: center; gap: var(--pos-space-base); color: var(--pos-color-link); }
  .app { display: flex; align-items: center; gap: var(--pos-space-small); padding: var(--pos-space-small) var(--pos-size-card-padding-inline); color: var(--pos-color-text-secondary); font-size: var(--pos-font-size-body); flex-shrink: 0; }
  .content { display: flex; flex: 1; min-block-size: 0; }
  .main { flex: 1; min-inline-size: 0; overflow: auto; }
  .aside { flex: 0 0 var(--pos-size-page-aside-width); overflow: auto; border-inline-start: var(--pos-size-divider) solid var(--pos-color-border); }
  ${APP_ICON_STYLES}
`;

export class SPageElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-page",
    props: { ...ID_PROP, heading: { type: "string" }, subheading: { type: "string" } },
    events: [],
    slots: ["aside", "secondary-actions"],
  };

  static readonly styles = PAGE_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const closeButton = createElementWith("button", "close", createCloseGlyph());
    closeButton.setAttribute("type", "button");
    closeButton.setAttribute("aria-label", "Close");
    closeButton.addEventListener("click", () => this.emit(PAGE_CLOSE_EVENT));
    const asideSlot = createSlot("aside");
    asideSlot.addEventListener("slotchange", () => this.requestUpdate());
    const appName = createElementWith("span", "app-name");
    appName.textContent = APP_NAME_PLACEHOLDER;
    root.append(
      createElementWith(
        "header",
        "header",
        closeButton,
        createElementWith("div", "titles", createElementWith("h1", "title"), createElementWith("div", "subtitle")),
        createElementWith("div", "actions", createSlot("secondary-actions")),
      ),
      createElementWith("div", "app", createAppIcon(), appName),
      createElementWith("div", "content", createElementWith("main", "main", createSlot()), createElementWith("aside", "aside", asideSlot)),
    );
  }

  protected renderContent(root: ShadowRoot): void {
    const { heading, subheading } = this.getPropValues();
    queryRequired(root, ".title").textContent = typeof heading === "string" ? heading : "";
    const subtitle = queryRequired(root, ".subtitle");
    subtitle.textContent = typeof subheading === "string" ? subheading : "";
    subtitle.hidden = typeof subheading !== "string";
    queryRequired(root, ".aside").hidden = !hasAssignedContent(queryRequired<HTMLSlotElement>(root, "slot[name=aside]"));
  }
}

export class SPosBlockElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-pos-block",
    props: { ...ID_PROP, heading: { type: "string" } },
    events: [],
    slots: ["secondary-actions"],
  };

  static readonly styles = `${CARD_STYLES} .header { min-block-size: var(--pos-size-block-header-height); }`;

  protected buildContent(root: ShadowRoot): void {
    root.append(
      createElementWith(
        "div",
        "header",
        createAppIcon(),
        createElementWith("h2", "title"),
        createElementWith("div", "actions", createSlot("secondary-actions")),
      ),
      createElementWith("div", "body", createSlot()),
    );
  }

  protected renderContent(root: ShadowRoot): void {
    const heading = this.getPropValue("heading");
    queryRequired(root, ".title").textContent = typeof heading === "string" ? heading : APP_NAME_PLACEHOLDER;
  }
}

const EMPTY_STATE_STYLES = `
  :host { display: flex; flex-direction: column; align-items: center; gap: var(--pos-space-small); max-inline-size: var(--pos-size-empty-state-width); margin-inline: auto !important; text-align: center; font-family: var(--pos-font-family); color: var(--pos-color-text); }
  .graphic { display: flex; justify-content: center; }
  .title { margin: 0; font-size: var(--pos-font-size-body); font-weight: var(--pos-font-weight-medium); line-height: var(--pos-font-line-height); }
  .subtitle { margin: 0; color: var(--pos-color-text-secondary); font-size: var(--pos-font-size-body); line-height: var(--pos-font-line-height); }
  .actions { display: flex; flex-direction: column; align-items: stretch; align-self: stretch; gap: var(--pos-size-button-gap); margin-block-start: var(--pos-space-small); }
`;

export class SEmptyStateElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-empty-state",
    props: { heading: { type: "string" }, subheading: { type: "string" } },
    events: [],
    slots: ["graphic", "primary-action", "secondary-actions"],
  };

  static readonly styles = EMPTY_STATE_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const slots = [createSlot("graphic"), createSlot("primary-action"), createSlot("secondary-actions")];
    for (const slot of slots) slot.addEventListener("slotchange", () => this.requestUpdate());
    const [graphicSlot, primaryActionSlot, secondaryActionsSlot] = slots;
    root.append(
      createElementWith("div", "graphic", graphicSlot),
      createElementWith("h2", "title"),
      createElementWith("p", "subtitle"),
      createElementWith("div", "actions", primaryActionSlot, secondaryActionsSlot),
    );
  }

  protected renderContent(root: ShadowRoot): void {
    const { heading, subheading } = this.getPropValues();
    const title = queryRequired(root, ".title");
    title.textContent = typeof heading === "string" ? heading : "";
    title.hidden = typeof heading !== "string";
    const subtitle = queryRequired(root, ".subtitle");
    subtitle.textContent = typeof subheading === "string" ? subheading : "";
    subtitle.hidden = typeof subheading !== "string";
    queryRequired(root, ".graphic").hidden = !hasAssignedContent(queryRequired<HTMLSlotElement>(root, "slot[name=graphic]"));
    queryRequired(root, ".actions").hidden = !["primary-action", "secondary-actions"].some((name) =>
      hasAssignedContent(queryRequired<HTMLSlotElement>(root, `slot[name=${name}]`)),
    );
  }
}
