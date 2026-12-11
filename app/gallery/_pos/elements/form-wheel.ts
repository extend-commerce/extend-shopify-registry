import { createElementWith } from "./form-dom";

/** Rows drawn around the selected one. The wheel is a cylinder, so the outer rows are squeezed and cut off. */
const VISIBLE_OFFSETS: readonly number[] = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
// A mouse wheel or trackpad has to travel this far to move the selection by one row.
const WHEEL_SCROLL_DISTANCE = 40;

export type WheelAlignment = "start" | "center" | "end";

export interface WheelColumn {
  readonly element: HTMLElement;
  setItems(items: readonly string[]): void;
  setIndex(index: number): void;
  readIndex(): number;
}

export interface WheelOptions {
  readonly className: string;
  readonly label: string;
  readonly alignment: WheelAlignment;
  /** Called with the new index when the user moves the wheel. Setting the index from code does not call it. */
  readonly onSelect: (index: number) => void;
}

export const WHEEL_STYLES = `
  .wheels { position: relative; display: flex; justify-content: center; block-size: var(--pos-size-wheel-height); overflow: hidden; }
  .band { position: absolute; inset-inline: 0; inset-block-start: 50%; block-size: var(--pos-size-wheel-band-height); margin-block-start: calc(var(--pos-size-wheel-band-height) / -2); border-radius: var(--pos-radius-picker-band); background: var(--pos-color-field-fill); }
  .wheel { position: relative; flex-shrink: 0; block-size: 100%; outline: none; cursor: pointer; }
  .wheel:focus-visible { outline: var(--pos-state-focus-width) solid var(--pos-color-action); }
  .slot { position: absolute; inset-inline: 0; inset-block-start: 50%; display: flex; align-items: center; justify-content: center; block-size: var(--pos-size-wheel-band-height); margin-block-start: calc(var(--pos-size-wheel-band-height) / -2); font-size: var(--pos-font-size-wheel); line-height: var(--pos-font-line-height); white-space: nowrap; color: var(--pos-color-field-label); transform: translateY(calc(var(--pos-size-wheel-radius) * sin(calc(var(--offset) * var(--pos-wheel-step))))) scaleY(cos(calc(var(--offset) * var(--pos-wheel-step)))); }
  .slot[data-selected] { color: var(--pos-color-text); }
  .wheel[data-alignment=start] .slot { justify-content: flex-start; }
  .wheel[data-alignment=end] .slot { justify-content: flex-end; }
`;

function clampIndex(index: number, itemCount: number): number {
  return Math.max(0, Math.min(index, itemCount - 1));
}

export function createWheelColumn({ className, label, alignment, onSelect }: WheelOptions): WheelColumn {
  const element = createElementWith("div", `wheel ${className}`);
  element.tabIndex = 0;
  element.setAttribute("role", "listbox");
  element.setAttribute("aria-label", label);
  element.dataset.alignment = alignment;
  let items: readonly string[] = [];
  let index = 0;
  let scrolled = 0;

  const slots = VISIBLE_OFFSETS.map((offset) => {
    const slot = createElementWith("div", "slot");
    slot.style.setProperty("--offset", String(offset));
    slot.setAttribute("role", "option");
    slot.toggleAttribute("data-selected", offset === 0);
    slot.setAttribute("aria-selected", String(offset === 0));
    slot.addEventListener("click", () => choose(index + offset));
    element.append(slot);
    return slot;
  });

  function draw(): void {
    slots.forEach((slot, position) => {
      const item = items[index + VISIBLE_OFFSETS[position]];
      slot.textContent = item ?? "";
      slot.hidden = item === undefined;
    });
  }

  function choose(next: number): void {
    const clamped = clampIndex(next, items.length);
    if (clamped === index) return;
    index = clamped;
    draw();
    onSelect(index);
  }

  element.addEventListener("wheel", (event) => {
    event.preventDefault();
    scrolled += event.deltaY;
    const steps = Math.trunc(scrolled / WHEEL_SCROLL_DISTANCE);
    if (steps === 0) return;
    scrolled -= steps * WHEEL_SCROLL_DISTANCE;
    choose(index + steps);
  });
  element.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    choose(index + (event.key === "ArrowDown" ? 1 : -1));
  });

  return {
    element,
    setItems(next) {
      items = next;
      index = clampIndex(index, items.length);
      draw();
    },
    setIndex(next) {
      index = clampIndex(next, items.length);
      draw();
    },
    readIndex: () => index,
  };
}
