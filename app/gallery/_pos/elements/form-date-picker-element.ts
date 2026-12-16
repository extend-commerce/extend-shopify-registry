import type { ElementSpec } from "./element-spec";
import { createButton, createElementWith, queryRequired } from "./form-dom";
import { PickerBase, PICKER_CARD_STYLES } from "./form-picker-base";
import { FIELD_EVENTS, VALUE_PROP } from "./form-specs";
import { addMonths, buildMonthWeeks, formatIsoDate, MONTH_NAMES, parseIsoDate, WEEKDAY_LABELS, type DateParts } from "./form-values";
import { ID_PROP } from "./shared-specs";

const DAYS_IN_A_WEEK = 7;
const MONTHS_PER_ROW = 3;

const DATE_PICKER_STYLES = `
  ${PICKER_CARD_STYLES}
  .header { display: flex; align-items: center; min-block-size: var(--pos-size-picker-header-height); margin-inline-end: calc(-1 * var(--pos-size-picker-card-padding-inline)); }
  .title { display: flex; align-items: center; gap: var(--pos-space-small-100); flex: 1; padding: 0; border: 0; background: none; font: inherit; font-size: var(--pos-font-size-picker-title); font-weight: var(--pos-font-weight-strong); color: var(--pos-color-text); cursor: pointer; text-align: start; }
  .arrow { display: grid; place-items: center; padding: 0; border: 0; background: none; color: var(--pos-color-action); inline-size: var(--pos-size-picker-arrow-width); block-size: var(--pos-size-picker-header-height); cursor: pointer; }
  .arrow svg { inline-size: var(--pos-size-picker-arrow-icon); block-size: var(--pos-size-picker-arrow-icon); }
  .title svg { color: var(--pos-color-action); inline-size: var(--pos-size-picker-title-chevron); block-size: var(--pos-size-picker-title-chevron); }
  .weekdays, .grid { display: grid; grid-template-columns: repeat(${DAYS_IN_A_WEEK}, var(--pos-size-picker-day-width)); justify-content: center; margin-inline: calc(-1 * var(--pos-size-picker-card-padding-inline)); }
  .weekday { display: grid; place-items: center; block-size: var(--pos-size-picker-weekday-height); font-size: var(--pos-font-size-picker-weekday); font-weight: var(--pos-font-weight-strong); color: var(--pos-color-field-label); }
  .day { display: grid; place-items: center; padding: 0; border: 0; background: none; block-size: var(--pos-size-picker-day-height); font: inherit; font-size: var(--pos-font-size-picker-day); color: var(--pos-color-text); cursor: pointer; }
  .day .number { display: grid; place-items: center; inline-size: var(--pos-size-picker-day-circle); block-size: var(--pos-size-picker-day-circle); border-radius: var(--pos-radius-pill); }
  .day[aria-pressed=true] .number { background: var(--pos-color-link); color: var(--pos-color-surface); }
  .months { display: grid; grid-template-columns: repeat(${MONTHS_PER_ROW}, 1fr); }
  .month { padding: 0; border: 0; background: none; block-size: var(--pos-size-picker-day-height); font: inherit; font-size: var(--pos-font-size-picker-day); color: var(--pos-color-text); cursor: pointer; }
  .month[aria-pressed=true] { color: var(--pos-color-link); font-weight: var(--pos-font-weight-strong); }
`;

function createChevron(direction: "left" | "right"): SVGElement {
  const namespace = "http://www.w3.org/2000/svg";
  const glyph = document.createElementNS(namespace, "svg");
  glyph.setAttribute("viewBox", "0 0 16 16");
  glyph.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(namespace, "path");
  path.setAttribute("d", direction === "left" ? "M10 3 5 8l5 5" : "m6 3 5 5-5 5");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.8");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  glyph.append(path);
  return glyph;
}

function readTodayParts(): DateParts {
  const today = new Date();
  return { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };
}

type CalendarMode = "days" | "months";

export class SDatePickerElement extends PickerBase {
  static readonly spec: ElementSpec = { tag: "s-date-picker", props: { ...ID_PROP, value: VALUE_PROP }, events: FIELD_EVENTS, slots: [] };

  static readonly styles = DATE_PICKER_STYLES;

  #shownYear = 0;
  #shownMonth = 1;
  #mode: CalendarMode = "days";

  protected isChangeOnSelection(): boolean {
    return true;
  }

  protected buildBody(): HTMLElement {
    const title = createElementWith("button", "title", createElementWith("span", "title-text"), createChevron("right"));
    title.type = "button";
    title.addEventListener("click", () => {
      this.#mode = this.#mode === "days" ? "months" : "days";
      this.requestUpdate();
    });
    const previous = createElementWith("button", "arrow previous", createChevron("left"));
    const next = createElementWith("button", "arrow next", createChevron("right"));
    for (const [button, label, direction] of [[previous, "Previous", -1], [next, "Next", 1]] as const) {
      button.type = "button";
      button.setAttribute("aria-label", label);
      button.addEventListener("click", () => this.#move(direction));
    }
    return createElementWith("div", "calendar", createElementWith("div", "header", title, previous, next), createElementWith("div", "view"));
  }

  protected prepareToOpen(): void {
    const date = parseIsoDate(this.readValue()) ?? readTodayParts();
    this.#shownYear = date.year;
    this.#shownMonth = date.month;
    this.#mode = "days";
  }

  protected renderBody(root: ShadowRoot): void {
    const isDays = this.#mode === "days";
    queryRequired(root, ".title-text").textContent = isDays ? `${MONTH_NAMES[this.#shownMonth - 1]} ${this.#shownYear}` : String(this.#shownYear);
    const view = queryRequired(root, ".view");
    view.replaceChildren(...(isDays ? this.#drawDays() : this.#drawMonths()));
  }

  #move(direction: 1 | -1): void {
    const moved = addMonths({ year: this.#shownYear, month: this.#shownMonth, day: 1 }, this.#mode === "days" ? direction : direction * MONTH_NAMES.length);
    this.#shownYear = moved.year;
    this.#shownMonth = moved.month;
    this.requestUpdate();
  }

  #drawDays(): HTMLElement[] {
    const selected = parseIsoDate(this.readValue());
    const weekdays = createElementWith(
      "div",
      "weekdays",
      ...WEEKDAY_LABELS.map((label) => {
        const cell = createElementWith("span", "weekday");
        cell.textContent = label;
        return cell;
      }),
    );
    const cells = buildMonthWeeks(this.#shownYear, this.#shownMonth)
      .flat()
      .map((day) => {
        if (day === null) return createElementWith("span", "day");
        const button = createElementWith("button", "day", createElementWith("span", "number"));
        button.type = "button";
        queryRequired(button, ".number").textContent = String(day);
        const isSelected = selected?.year === this.#shownYear && selected.month === this.#shownMonth && selected.day === day;
        button.setAttribute("aria-pressed", String(isSelected));
        button.addEventListener("click", () => this.select(formatIsoDate({ year: this.#shownYear, month: this.#shownMonth, day })));
        return button;
      });
    return [weekdays, createElementWith("div", "grid", ...cells)];
  }

  #drawMonths(): HTMLElement[] {
    const selected = parseIsoDate(this.readValue());
    const buttons = MONTH_NAMES.map((name, index) => {
      const button = createButton("month", name, name.slice(0, 3));
      button.setAttribute("aria-pressed", String(selected?.year === this.#shownYear && selected.month === index + 1));
      button.addEventListener("click", () => {
        this.#shownMonth = index + 1;
        this.#mode = "days";
        this.requestUpdate();
      });
      return button;
    });
    return [createElementWith("div", "months", ...buttons)];
  }
}
