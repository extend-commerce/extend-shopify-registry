import type { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createElementWith, queryRequired } from "../../_pos/elements/shadow-dom";
import {
  buildMonthWeeks,
  daysInMonth,
  formatIsoDate,
  isDateAllowed,
  pickDate,
  readIsoDate,
  readMonth,
  readSelection,
  readWeekday,
  shiftDate,
  shiftMonth,
  writeSelection,
  type DateConstraints,
  type DatePickerType,
} from "./date-rules";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { drawFieldIcon } from "./field-icons";
import { isExplicit, markExplicit } from "./form-defaults";
import { DATE_PICKER_SPEC } from "./form-element-specs";

const DATE_PICKER_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; }
  .header { display: flex; align-items: center; justify-content: space-between; padding-block-end: var(--ext-space-small-100); }
  .title { font-weight: var(--ext-font-weight-strong); color: var(--ext-color-field-value); }
  .nav { display: flex; align-items: center; justify-content: center; inline-size: var(--ext-size-icon); block-size: var(--ext-size-icon); margin: 0; padding: 0; border: 0; border-radius: var(--ext-radius-small); background: none; color: var(--ext-color-field-label); cursor: pointer; }
  .nav svg { display: block; inline-size: 100%; block-size: 100%; fill: currentColor; }
  .nav:disabled { opacity: var(--ext-state-disabled-opacity); cursor: default; }
  .grid { inline-size: 100%; border-collapse: separate; border-spacing: 0; table-layout: fixed; text-align: center; }
  .grid th { padding-block: var(--ext-space-small-200); color: var(--ext-color-field-label); font-size: var(--ext-font-size-small); font-weight: var(--ext-font-weight-regular); }
  .grid td { padding: 0; }
  .day { box-sizing: border-box; inline-size: 100%; min-inline-size: var(--ext-size-calendar-day-width); block-size: var(--ext-size-calendar-day-height); margin: 0; padding: 0; border: var(--ext-size-border-base) solid transparent; border-radius: var(--ext-radius-base); background: none; color: var(--ext-color-field-value); font: inherit; cursor: pointer; }
  .day[aria-current="date"] { border-color: var(--ext-color-border); font-weight: var(--ext-font-weight-strong); }
  .day[data-in-range] { background: var(--ext-color-selected-fill); }
  .day[aria-pressed="true"] { background: var(--ext-color-action); border-color: var(--ext-color-action); color: var(--ext-color-on-action); }
  .day:disabled { color: var(--ext-color-field-label); opacity: var(--ext-state-disabled-opacity); cursor: default; text-decoration: line-through; }
  .day:focus-visible, .nav:focus-visible { outline: var(--ext-state-focus-width) solid var(--ext-color-action); outline-offset: var(--ext-size-border-base); }
`;

const KEY_STEPS: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const MAX_SKIPPED_DAYS = 62;

function readLocale(): string {
  const requested = document.documentElement.lang;
  return requested !== "" && Intl.DateTimeFormat.supportedLocalesOf(requested).length > 0 ? requested : "en";
}

function formatInUtc(isoDate: string, options: Intl.DateTimeFormatOptions): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat(readLocale(), { ...options, timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * A calendar. `value` is a date, a list of dates or a range, by `type`. `input` fires on every pick and `change` when the
 * choice is complete, which for a range is its end date. `viewchange` fires when the month changes.
 */
export class SDatePickerElement extends ExtensionElement {
  static readonly spec = DATE_PICKER_SPEC;
  static readonly styles = DATE_PICKER_STYLES;

  #focusedDate: string | undefined;
  #pendingStart: string | undefined;
  #shouldRestoreFocus = false;

  protected buildContent(root: ShadowRoot): void {
    const previous = this.createNavigation("prev", "Previous month", "arrow-left", -1);
    const next = this.createNavigation("next", "Next month", "arrow-right", 1);
    const title = createElementWith("div", "title");
    title.setAttribute("aria-live", "polite");
    const grid = document.createElement("table");
    grid.className = "grid";
    grid.setAttribute("role", "grid");
    grid.append(document.createElement("thead"), document.createElement("tbody"));
    grid.addEventListener("click", (event) => this.pickFromClick(event));
    grid.addEventListener("keydown", (event) => this.moveWithKeys(event));
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(createElementWith("div", "header", previous, title, next), grid, responsive);
  }

  /** The month shown. It is the `view` once set, then `defaultView`, then the month of the first chosen date, then this month. */
  readView(): string {
    const view = this.readExplicitOrDefault("view", "defaultView");
    const month = view === undefined ? undefined : readMonth(view);
    if (month) return month;
    const [first] = this.readDates();
    return first ? first.slice(0, 7) : formatIsoDate(new Date()).slice(0, 7);
  }

  protected getPropValue(name: string): unknown {
    if (name === "value" && !isExplicit(this, "value")) return readText(this.readOwn("defaultValue")) ?? "";
    return super.getPropValue(name);
  }

  protected setPropValue(name: string, value: unknown): void {
    if (name === "value" || name === "view") markExplicit(this, name);
    super.setPropValue(name, value);
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const view = this.readView();
    queryRequired(root, ".title").textContent = formatInUtc(`${view}-01`, { month: "long", year: "numeric" });
    this.renderWeekdays(queryRequired(root, "thead"));
    const isDisabled = this.readOwn("disabled") === true;
    for (const button of root.querySelectorAll<HTMLButtonElement>(".nav")) button.disabled = isDisabled;
    const focusTarget = this.renderDays(queryRequired(root, "tbody"), view, isDisabled);
    if (this.#shouldRestoreFocus) {
      this.#shouldRestoreFocus = false;
      focusTarget?.focus();
    }
  }

  private readType(): DatePickerType {
    const type = this.readOwn("type");
    return type === "multiple" || type === "range" ? type : "single";
  }

  private readDates(): string[] {
    return readSelection(readText(this.getPropValue("value")) ?? "", this.readType());
  }

  private readConstraints(): DateConstraints {
    return {
      allow: readText(this.readOwn("allow")) ?? "",
      disallow: readText(this.readOwn("disallow")) ?? "",
      allowDays: readText(this.readOwn("allowDays")) ?? "",
      disallowDays: readText(this.readOwn("disallowDays")) ?? "",
    };
  }

  private readExplicitOrDefault(name: string, defaultName: string): string | undefined {
    return isExplicit(this, name) ? readText(super.getPropValue(name)) : readText(this.readOwn(defaultName));
  }

  private createNavigation(className: string, label: string, iconName: string, delta: number): HTMLButtonElement {
    const button = createElementWith("button", `nav ${className}`) as HTMLButtonElement;
    button.type = "button";
    button.setAttribute("aria-label", label);
    const drawing = drawFieldIcon(iconName);
    if (drawing) button.append(drawing);
    button.addEventListener("click", () => this.changeView(shiftMonth(this.readView(), delta)));
    return button;
  }

  private renderWeekdays(head: HTMLElement): void {
    const sunday = "2023-01-01";
    const names = Array.from({ length: 7 }, (_, index) => formatInUtc(shiftDate(sunday, index), { weekday: "short" }));
    const longNames = Array.from({ length: 7 }, (_, index) => formatInUtc(shiftDate(sunday, index), { weekday: "long" }));
    const row = createElementWith("tr", "weekdays");
    names.forEach((name, index) => {
      const cell = createElementWith("th", "weekday", document.createTextNode(name.slice(0, 2)));
      cell.setAttribute("scope", "col");
      cell.setAttribute("abbr", longNames[index]);
      row.append(cell);
    });
    head.replaceChildren(row);
  }

  /** Draws the weeks and returns the day that holds the tab stop. */
  private renderDays(body: HTMLElement, view: string, isDisabled: boolean): HTMLButtonElement | undefined {
    const dates = this.readDates();
    const constraints = this.readConstraints();
    const today = formatIsoDate(new Date());
    const [rangeStart, rangeEnd] = this.readType() === "range" && dates.length === 2 ? dates : [];
    const isPickable = (date: string): boolean => !isDisabled && isDateAllowed(date, constraints);
    const tabStop = this.chooseTabStop(view, dates, today, isPickable);
    let focusTarget: HTMLButtonElement | undefined;
    const rows = buildMonthWeeks(view).map((week) => {
      const row = document.createElement("tr");
      for (const date of week) {
        const cell = document.createElement("td");
        cell.setAttribute("role", "gridcell");
        if (date !== undefined) {
          const button = createElementWith("button", "day", document.createTextNode(String(Number(date.slice(8))))) as HTMLButtonElement;
          button.type = "button";
          button.dataset.date = date;
          button.disabled = !isPickable(date);
          button.tabIndex = date === tabStop ? 0 : -1;
          button.setAttribute("aria-label", formatInUtc(date, { dateStyle: "full" }));
          button.setAttribute("aria-pressed", String(dates.includes(date)));
          if (date === today) button.setAttribute("aria-current", "date");
          if (rangeStart !== undefined && rangeEnd !== undefined && date > rangeStart && date < rangeEnd) button.dataset.inRange = "";
          if (date === this.#focusedDate) focusTarget = button;
          cell.append(button);
        }
        row.append(cell);
      }
      return row;
    });
    body.replaceChildren(...rows);
    return focusTarget;
  }

  private chooseTabStop(view: string, dates: readonly string[], today: string, isPickable: (date: string) => boolean): string | undefined {
    const candidates = [this.#focusedDate, dates.find((date) => date.startsWith(view)), today, `${view}-01`];
    const inView = candidates.find((date): date is string => date !== undefined && date.startsWith(view) && isPickable(date));
    if (inView) return inView;
    return buildMonthWeeks(view).flat().find((date): date is string => date !== undefined && isPickable(date));
  }

  private pickFromClick(event: Event): void {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>(".day") : null;
    const date = button?.dataset.date;
    if (!button || date === undefined || button.disabled) return;
    this.#focusedDate = date;
    this.#shouldRestoreFocus = true;
    const change = pickDate(this.readType(), this.readDates(), date, this.#pendingStart);
    this.#pendingStart = change.pendingStart;
    this.setPropValue("value", writeSelection(change.dates, this.readType()));
    this.emit("input");
    if (change.isComplete) this.emit("change");
  }

  private moveWithKeys(event: KeyboardEvent): void {
    const current = event.target instanceof HTMLElement ? event.target.dataset.date : undefined;
    if (current === undefined) return;
    const target = this.findKeyTarget(event, current);
    if (target === undefined) return;
    event.preventDefault();
    this.#focusedDate = target;
    this.#shouldRestoreFocus = true;
    if (target.slice(0, 7) !== this.readView()) {
      this.changeView(target.slice(0, 7));
      return;
    }
    this.requestUpdate();
  }

  private findKeyTarget(event: KeyboardEvent, current: string): string | undefined {
    const constraints = this.readConstraints();
    const step = KEY_STEPS[event.key];
    if (step !== undefined) return this.skipDisallowed(current, step, constraints);
    if (event.key === "Home") return shiftDate(current, -readWeekday(current));
    if (event.key === "End") return shiftDate(current, 6 - readWeekday(current));
    if (event.key === "PageUp" || event.key === "PageDown") {
      const months = (event.shiftKey ? 12 : 1) * (event.key === "PageUp" ? -1 : 1);
      const month = shiftMonth(current.slice(0, 7), months);
      const day = Math.min(Number(current.slice(8)), daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5))));
      return `${month}-${String(day).padStart(2, "0")}`;
    }
    return undefined;
  }

  /** Steps over days that cannot be picked, because a disabled button cannot take focus. */
  private skipDisallowed(from: string, step: number, constraints: DateConstraints): string | undefined {
    let candidate = shiftDate(from, step);
    for (let skipped = 0; skipped < MAX_SKIPPED_DAYS; skipped += 1) {
      if (isDateAllowed(candidate, constraints)) return candidate;
      candidate = shiftDate(candidate, step);
    }
    return undefined;
  }

  private changeView(month: string): void {
    if (readIsoDate(`${month}-01`) === undefined) return;
    this.setPropValue("view", month);
    this.emit("viewchange");
  }
}

export const DATE_PICKER_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SDatePickerElement];
