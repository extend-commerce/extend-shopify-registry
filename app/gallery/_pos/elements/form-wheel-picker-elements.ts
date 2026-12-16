import type { ElementSpec } from "./element-spec";
import { createElementWith } from "./form-dom";
import { PickerBase, PICKER_CARD_STYLES } from "./form-picker-base";
import { FIELD_EVENTS, VALUE_PROP } from "./form-specs";
import { createWheelColumn, WHEEL_STYLES, type WheelColumn } from "./form-wheel";
import {
  countDaysInMonth,
  FIRST_WHEEL_YEAR,
  formatIsoDate,
  formatTimeValue,
  LAST_WHEEL_YEAR,
  MONTH_NAMES,
  parseIsoDate,
  parseTimeValue,
  readClockHour,
  readMeridiem,
  readTwentyFourHour,
  type DateParts,
  type Meridiem,
  type TimeParts,
} from "./form-values";
import { ID_PROP } from "./shared-specs";

const WHEEL_PICKER_STYLES = `
  ${PICKER_CARD_STYLES}
  ${WHEEL_STYLES}
  .card { padding-block-start: var(--pos-size-wheel-top-padding); padding-block-end: 0; }
  .wheel-month { inline-size: var(--pos-size-wheel-month-width); }
  .wheel-day { inline-size: var(--pos-size-wheel-day-width); }
  .wheel-year { inline-size: var(--pos-size-wheel-year-width); }
  .wheel-hour { inline-size: var(--pos-size-wheel-hour-width); }
  .wheel-minute { inline-size: var(--pos-size-wheel-minute-width); margin-inline-start: var(--pos-size-wheel-hour-gap); }
  .wheel-meridiem { inline-size: var(--pos-size-wheel-meridiem-width); margin-inline-start: var(--pos-size-wheel-meridiem-gap); }
  .actions { margin-block-start: var(--pos-size-wheel-actions-gap); margin-block-end: var(--pos-size-wheel-bottom-padding); }
`;
const DATE_SPINNER_STYLES = `
  ${WHEEL_PICKER_STYLES}
  .wheels { padding-inline-start: var(--pos-size-wheel-date-shift); }
`;

const TIME_PICKER_STYLES = `
  ${WHEEL_PICKER_STYLES}
  .wheels { padding-inline-end: var(--pos-size-wheel-time-shift); }
`;

const CLOCK_HOURS: readonly string[] = Array.from({ length: 12 }, (_, index) => String(index + 1));
const MINUTES: readonly string[] = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, "0"));
const MERIDIEMS: readonly Meridiem[] = ["AM", "PM"];
const YEARS: readonly string[] = Array.from({ length: LAST_WHEEL_YEAR - FIRST_WHEEL_YEAR + 1 }, (_, index) => String(FIRST_WHEEL_YEAR + index));

function createWheelsBody(...columns: WheelColumn[]): HTMLElement {
  return createElementWith("div", "wheels", createElementWith("div", "band"), ...columns.map((column) => column.element));
}

function listDayLabels(year: number, month: number): string[] {
  return Array.from({ length: countDaysInMonth(year, month) }, (_, index) => String(index + 1));
}

function readTodayParts(): DateParts {
  const today = new Date();
  return { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };
}

interface DateWheels {
  readonly monthWheel: WheelColumn;
  readonly dayWheel: WheelColumn;
  readonly yearWheel: WheelColumn;
}

interface TimeWheels {
  readonly hourWheel: WheelColumn;
  readonly minuteWheel: WheelColumn;
  readonly meridiemWheel: WheelColumn;
}

// Built while the base class constructor runs, before this class's own private fields exist, so the wheels live here.
const dateWheels = new WeakMap<SDateSpinnerElement, DateWheels>();
const timeWheels = new WeakMap<STimePickerElement, TimeWheels>();

export class SDateSpinnerElement extends PickerBase {
  static readonly spec: ElementSpec = { tag: "s-date-spinner", props: { ...ID_PROP, value: VALUE_PROP }, events: FIELD_EVENTS, slots: [] };

  static readonly styles = DATE_SPINNER_STYLES;

  // Shopify: `change` only fires when the user confirms the selection.
  protected isChangeOnSelection(): boolean {
    return false;
  }

  protected buildBody(): HTMLElement {
    const month = createWheelColumn({ className: "wheel-month", label: "Month", alignment: "center", onSelect: () => this.#pick() });
    const day = createWheelColumn({ className: "wheel-day", label: "Day", alignment: "center", onSelect: () => this.#pick() });
    const year = createWheelColumn({ className: "wheel-year", label: "Year", alignment: "center", onSelect: () => this.#pick() });
    dateWheels.set(this, { monthWheel: month, dayWheel: day, yearWheel: year });
    return createWheelsBody(month, day, year);
  }

  protected renderBody(): void {
    const date = parseIsoDate(this.readValue()) ?? readTodayParts();
    const { monthWheel, dayWheel, yearWheel } = this.#readWheels();
    monthWheel.setItems(MONTH_NAMES);
    monthWheel.setIndex(date.month - 1);
    dayWheel.setItems(listDayLabels(date.year, date.month));
    dayWheel.setIndex(date.day - 1);
    yearWheel.setItems(YEARS);
    yearWheel.setIndex(date.year - FIRST_WHEEL_YEAR);
  }

  #readWheels(): DateWheels {
    const wheels = dateWheels.get(this);
    if (!wheels) throw new Error("The date spinner has no wheels yet");
    return wheels;
  }

  // The day wheel is rebuilt for the new month in the next render, so the day is kept inside the month here.
  #pick(): void {
    const { monthWheel, dayWheel, yearWheel } = this.#readWheels();
    const year = FIRST_WHEEL_YEAR + yearWheel.readIndex();
    const month = monthWheel.readIndex() + 1;
    const day = Math.min(dayWheel.readIndex() + 1, countDaysInMonth(year, month));
    this.select(formatIsoDate({ year, month, day }));
  }
}

const MIDNIGHT: TimeParts = { hour: 0, minute: 0, second: 0 };

export class STimePickerElement extends PickerBase {
  static readonly spec: ElementSpec = { tag: "s-time-picker", props: { ...ID_PROP, value: VALUE_PROP }, events: FIELD_EVENTS, slots: [] };

  static readonly styles = TIME_PICKER_STYLES;

  protected isChangeOnSelection(): boolean {
    return true;
  }

  protected buildBody(): HTMLElement {
    const hour = createWheelColumn({ className: "wheel-hour", label: "Hour", alignment: "end", onSelect: () => this.#pick() });
    const minute = createWheelColumn({ className: "wheel-minute", label: "Minute", alignment: "center", onSelect: () => this.#pick() });
    const meridiem = createWheelColumn({ className: "wheel-meridiem", label: "AM or PM", alignment: "start", onSelect: () => this.#pick() });
    timeWheels.set(this, { hourWheel: hour, minuteWheel: minute, meridiemWheel: meridiem });
    return createWheelsBody(hour, minute, meridiem);
  }

  protected renderBody(): void {
    const time = parseTimeValue(this.readValue()) ?? MIDNIGHT;
    const { hourWheel, minuteWheel, meridiemWheel } = this.#readWheels();
    hourWheel.setItems(CLOCK_HOURS);
    hourWheel.setIndex(readClockHour(time.hour) - 1);
    minuteWheel.setItems(MINUTES);
    minuteWheel.setIndex(time.minute);
    meridiemWheel.setItems(MERIDIEMS);
    meridiemWheel.setIndex(MERIDIEMS.indexOf(readMeridiem(time.hour)));
  }

  #readWheels(): TimeWheels {
    const wheels = timeWheels.get(this);
    if (!wheels) throw new Error("The time picker has no wheels yet");
    return wheels;
  }

  #pick(): void {
    const { hourWheel, minuteWheel, meridiemWheel } = this.#readWheels();
    const previous = parseTimeValue(this.readValue()) ?? MIDNIGHT;
    const meridiem = MERIDIEMS[meridiemWheel.readIndex()];
    this.select(formatTimeValue({ hour: readTwentyFourHour(hourWheel.readIndex() + 1, meridiem), minute: minuteWheel.readIndex(), second: previous.second }));
  }
}
