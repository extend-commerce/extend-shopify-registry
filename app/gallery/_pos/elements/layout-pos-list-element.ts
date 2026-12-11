import type { ElementSpec } from "./element-spec";
import { PosElement } from "./pos-element";
import type { PosListRow, PosListTemplates } from "./pos-list-types";
import { renderTemplateNodes } from "./render-pos-list-template";
import { ID_PROP } from "./shared-specs";

/** How many rows from the end a scroll counts as "near the end". */
const LOAD_MORE_ROW_DISTANCE = 3;

interface ScrollMetrics {
  readonly scrollTop: number;
  readonly clientHeight: number;
  readonly scrollHeight: number;
}

export function isNearEnd(metrics: ScrollMetrics, distance: number): boolean {
  return metrics.scrollHeight - metrics.scrollTop - metrics.clientHeight <= distance;
}

const LIST_STYLES = `
  :host { overflow-y: auto; overscroll-behavior: contain; font-family: var(--pos-font-family); color: var(--pos-color-text); }
  .row { display: flex; align-items: center; gap: var(--pos-space-base); min-block-size: var(--pos-size-list-row-min-height); padding: var(--pos-space-small) var(--pos-size-card-padding-inline); border-block-end: var(--pos-size-divider) solid var(--pos-color-border); content-visibility: auto; contain-intrinsic-size: auto var(--pos-size-list-row-min-height); }
  .row[role="button"] { cursor: pointer; }
  .row[role="button"]:active { background: var(--pos-color-pressed-fill); }
  .row[role="button"]:focus-visible { outline: var(--pos-state-focus-width) solid var(--pos-color-action); outline-offset: calc(var(--pos-state-focus-width) * -1); }
  .loading { display: flex; justify-content: center; padding: var(--pos-space-base); }
`;

export class SPosListElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-pos-list",
    props: { ...ID_PROP, rows: { type: "object" }, itemTemplates: { type: "object" }, loadingMore: { type: "boolean", default: false } },
    events: ["loadmore", "rowclick"],
    slots: ["header"],
  };

  static readonly styles = LIST_STYLES;

  declare rows: readonly PosListRow[] | undefined;
  declare itemTemplates: PosListTemplates | undefined;
  declare loadingMore: boolean | undefined;

  #renderedRows: readonly PosListRow[] | undefined;
  #renderedTemplates: PosListTemplates | undefined;
  #loadMoreRequestedFor: readonly PosListRow[] | undefined;

  connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("scroll", this.#onScroll);
  }

  disconnectedCallback(): void {
    this.removeEventListener("scroll", this.#onScroll);
  }

  protected buildContent(root: ShadowRoot): void {
    const header = document.createElement("slot");
    header.name = "header";
    const rows = document.createElement("div");
    rows.className = "rows";
    const loading = document.createElement("div");
    loading.className = "loading";
    loading.setAttribute("role", "status");
    loading.setAttribute("aria-label", "Loading more");
    loading.append(document.createElement("s-spinner"));
    root.append(header, rows, loading);
  }

  protected renderContent(root: ShadowRoot): void {
    const loading = root.querySelector<HTMLElement>(".loading");
    if (loading) loading.hidden = this.loadingMore !== true;
    if (this.rows === this.#renderedRows && this.itemTemplates === this.#renderedTemplates) return;
    this.#renderedRows = this.rows;
    this.#renderedTemplates = this.itemTemplates;
    root.querySelector(".rows")?.replaceChildren(...this.#createRows());
  }

  #createRows(): HTMLElement[] {
    const templates = new Map((this.itemTemplates?.templates ?? []).map((template) => [template.templateId, template]));
    return (this.rows ?? []).map((row, index) => {
      const template = templates.get(row.templateFor);
      if (!template) throw new Error(`<s-pos-list> row ${row.id} names template "${row.templateFor}", which itemTemplates does not define`);
      const element = document.createElement("div");
      element.className = "row";
      element.append(...renderTemplateNodes(template.children, row));
      if (template.type === "button") this.#makeRowPressable(element, row, index);
      return element;
    });
  }

  #makeRowPressable(element: HTMLElement, row: PosListRow, index: number): void {
    element.setAttribute("role", "button");
    element.tabIndex = 0;
    const press = (): void => this.emit("rowclick", { item: row, index });
    element.addEventListener("click", press);
    element.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      press();
    });
  }

  readonly #onScroll = (): void => {
    if (this.loadingMore === true || !this.rows || this.#loadMoreRequestedFor === this.rows) return;
    const firstRow = this.shadowRoot?.querySelector(".row");
    const distance = (firstRow?.getBoundingClientRect().height ?? 0) * LOAD_MORE_ROW_DISTANCE;
    if (!isNearEnd(this, distance)) return;
    this.#loadMoreRequestedFor = this.rows;
    this.emit("loadmore");
  };
}
