/** A position on the pack, in percent of its width and height. */
export type Point = { x: number; y: number };

const MIN_SPAN = 45; // how far a stroke must reach to tear the pack
const TOOTH_STEP = 3.5; // distance between the teeth of the torn edge
const TOOTH_DEPTH = 0.9;

// Clockwise from the top left, at perimeter positions 0, 100, 200 and 300.
const CORNERS: Point[] = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
  { x: 0, y: 100 },
];

/** Used when the fan lets the app tear the pack. */
export const DEFAULT_TEAR: Point[] = [
  { x: 0, y: 17 },
  { x: 100, y: 15 },
];

const clamp = (n: number) => Math.max(0, Math.min(100, n));

export function toPoint(x: number, y: number, box: DOMRect): Point {
  return {
    x: clamp(((x - box.left) / box.width) * 100),
    y: clamp(((y - box.top) / box.height) * 100),
  };
}

export function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function canTear(path: Point[]) {
  const xs = path.map((p) => p.x);
  const ys = path.map((p) => p.y);
  return (
    Math.max(
      Math.max(...xs) - Math.min(...xs),
      Math.max(...ys) - Math.min(...ys),
    ) >= MIN_SPAN
  );
}

/** Where the line from `from` through `through` leaves the pack. */
function extendToEdge(from: Point, through: Point): Point {
  const dx = through.x - from.x;
  const dy = through.y - from.y;
  const limits = [Infinity];
  if (dx) limits.push(((dx > 0 ? 100 : 0) - through.x) / dx);
  if (dy) limits.push(((dy > 0 ? 100 : 0) - through.y) / dy);
  const t = Math.min(...limits);
  if (!Number.isFinite(t)) return through;
  return { x: clamp(through.x + dx * t), y: clamp(through.y + dy * t) };
}

function addTeeth(path: Point[]): Point[] {
  const result = [path[0]];
  let side = 1;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const length = distance(a, b);
    if (length === 0) continue;
    const teeth = Math.max(1, Math.round(length / TOOTH_STEP));
    for (let k = 0; k < teeth; k++) {
      const t = (k + 0.5) / teeth;
      result.push({
        x: clamp(a.x + (b.x - a.x) * t - ((b.y - a.y) / length) * TOOTH_DEPTH * side),
        y: clamp(a.y + (b.y - a.y) * t + ((b.x - a.x) / length) * TOOTH_DEPTH * side),
      });
      side = -side;
    }
  }
  return [...result, path[path.length - 1]];
}

/** Position along the edge of the pack, clockwise, from 0 to 400. */
function perimeter({ x, y }: Point) {
  const sides = [
    { gap: y, at: x },
    { gap: 100 - x, at: 100 + y },
    { gap: 100 - y, at: 300 - x },
    { gap: x, at: 400 - y },
  ];
  return sides.reduce((a, b) => (b.gap < a.gap ? b : a)).at % 400;
}

/** The corners passed when walking clockwise along the edge. */
function cornersBetween(start: number, end: number) {
  const length = (end - start + 400) % 400;
  return CORNERS.map((corner, i) => ({
    corner,
    ahead: (i * 100 - start + 400) % 400,
  }))
    .filter(({ ahead }) => ahead < length)
    .sort((a, b) => a.ahead - b.ahead)
    .map(({ corner }) => corner);
}

function mean(points: Point[]): Point {
  return {
    x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
    y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
  };
}

function toClipPath(points: Point[]) {
  const list = points.map((p) => `${p.x.toFixed(2)}% ${p.y.toFixed(2)}%`);
  return `polygon(evenodd, ${list.join(", ")})`;
}

/**
 * Splits the pack along a hand-drawn stroke. The stroke can start anywhere: its ends are
 * carried on to the edges. With the even-odd rule the two pieces always add up to the
 * whole pack, even when the stroke crosses itself.
 */
export function tear(path: Point[]) {
  const last = path.length - 1;
  const reach = Math.min(3, last); // a few points back, for a steady direction
  const start = extendToEdge(path[reach], path[0]);
  const end = extendToEdge(path[last - reach], path[last]);
  const edge = addTeeth([start, ...path, end]);

  const from = perimeter(start);
  const to = perimeter(end);
  const first = [...edge, ...cornersBetween(to, from)];
  const second = [...edge, ...cornersBetween(from, to).reverse()];

  const a = mean(first);
  const b = mean(second);
  const gap = distance(a, b) || 1;
  return {
    clipPaths: [toClipPath(first), toClipPath(second)] as const,
    /** Unit vector in which the first piece flies off; the second goes the other way. */
    direction: { x: (a.x - b.x) / gap, y: (a.y - b.y) / gap },
  };
}
