export type ValuePart = { text: string; offset: number };

const MILLISECONDS_PER_SECOND = 1000;
export const MIN_DURATION_MS = 100;
export const MAX_DURATION_MS = 250;

export function splitTopLevel(value: string, separator: "," | " "): ValuePart[] {
  const parts: ValuePart[] = [];
  let depth = 0;
  let start = 0;

  const pushPart = (end: number): void => {
    const raw = value.slice(start, end);
    const text = raw.trim();
    if (text) parts.push({ text, offset: start + raw.indexOf(text) });
  };

  for (let index = 0; index < value.length; index++) {
    const character = value[index];
    if (character === "(" || character === "[") depth++;
    else if (character === ")" || character === "]") depth = Math.max(0, depth - 1);
    const isSeparator = separator === "," ? character === "," : /\s/.test(character);
    if (depth === 0 && isSeparator) {
      pushPart(index);
      start = index + 1;
    }
  }
  pushPart(value.length);
  return parts;
}

export function parseTimeToMilliseconds(token: string): number | null {
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+))(ms|s)$/i.exec(token);
  if (!match) return null;
  const amount = Number(match[1]);
  const milliseconds = match[2].toLowerCase() === "s" ? amount * MILLISECONDS_PER_SECOND : amount;
  return Number(milliseconds.toFixed(3));
}

export function isDurationOutsideRange(milliseconds: number): boolean {
  if (milliseconds === 0) return false;
  return milliseconds < MIN_DURATION_MS || milliseconds > MAX_DURATION_MS;
}
