export interface StepLimits {
  readonly step: number;
  readonly min?: number;
  readonly max?: number;
}

function countDecimals(value: number): number {
  const [, fraction = ""] = String(value).split(".");
  return fraction.length;
}

function readNumber(text: string): number {
  const value = text.trim() === "" ? Number.NaN : Number(text);
  return Number.isFinite(value) ? value : 0;
}

/**
 * The text a field shows after one press of a stepper or an arrow key. A step that would pass `min` or `max` lands on the
 * limit, as the types say, and the decimals of the step and of the current value are kept so 0.1 + 0.2 reads 0.3.
 */
export function stepNumberText(text: string, direction: 1 | -1, { step, min, max }: StepLimits): string {
  const current = readNumber(text);
  const decimals = Math.max(countDecimals(step), countDecimals(current));
  let next = current + direction * step;
  if (max !== undefined && next > max) next = max;
  if (min !== undefined && next < min) next = min;
  return next.toFixed(decimals);
}

/** Whether a press in this direction would change the value. A field at its limit has nothing left to step. */
export function canStepNumber(text: string, direction: 1 | -1, { min, max }: StepLimits): boolean {
  const current = readNumber(text);
  if (direction === 1) return max === undefined || current < max;
  return min === undefined || current > min;
}
