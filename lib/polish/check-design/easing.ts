const SAMPLE_POINTS = [0.25, 0.5, 0.75];
const EASE_IN_MARGIN = 0.02;
const BISECTION_STEPS = 40;

type Curve = { x1: number; y1: number; x2: number; y2: number };

function bezierAt(progress: number, control1: number, control2: number): number {
  const inverse = 1 - progress;
  return 3 * inverse * inverse * progress * control1 + 3 * inverse * progress * progress * control2 + progress ** 3;
}

function solveY(x: number, curve: Curve): number {
  let low = 0;
  let high = 1;
  for (let step = 0; step < BISECTION_STEPS; step++) {
    const middle = (low + high) / 2;
    if (bezierAt(middle, curve.x1, curve.x2) < x) low = middle;
    else high = middle;
  }
  return bezierAt((low + high) / 2, curve.y1, curve.y2);
}

/**
 * A curve eases in when it sits below the straight line at every sample point:
 * it starts slowly and never catches up early. An ease-in-out curve crosses the
 * line, so it is not flagged. Curves with x outside 0 to 1 are invalid CSS and are skipped.
 */
export function isEaseInCurve(curve: Curve): boolean {
  const isValid = curve.x1 >= 0 && curve.x1 <= 1 && curve.x2 >= 0 && curve.x2 <= 1;
  if (!isValid) return false;
  return SAMPLE_POINTS.every((x) => solveY(x, curve) < x - EASE_IN_MARGIN);
}

export function parseCubicBezier(text: string): Curve | null {
  const match = /^cubic-bezier\(([^)]*)\)$/i.exec(text.trim());
  if (!match) return null;
  const numbers = match[1].split(",").map((part) => Number(part.trim()));
  if (numbers.length !== 4 || numbers.some((number) => Number.isNaN(number))) return null;
  const [x1, y1, x2, y2] = numbers;
  return { x1, y1, x2, y2 };
}
