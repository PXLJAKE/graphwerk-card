/**
 * Calculations on a series without code: smoothing, rate of change, running totals and a trend line.
 * They run after grouping, on at most a few thousand points, in one pass each.
 */
import { parseDuration } from "./duration";
import type { Point } from "./types";

export type CalcType = "moving_average" | "change" | "sum" | "integral" | "delta" | "trend";

export interface CalcConfig {
  type: CalcType;
  /** moving_average: how far back the average looks (default 1h). */
  window?: string;
  /** change: the time the change refers to (default 1h, i.e. "per hour"). */
  per?: string;
}

const TYPES: readonly string[] = ["moving_average", "change", "sum", "integral", "delta", "trend"];
const HOUR = 3_600_000;

/** Accepts `calc: change`, `calc: { type: moving_average, window: 30min }` or a list of both. */
export function normalizeCalc(raw: unknown): CalcConfig[] {
  const list = Array.isArray(raw) ? raw : raw === undefined || raw === null ? [] : [raw];
  const out: CalcConfig[] = [];
  for (const item of list) {
    const step = typeof item === "string" ? { type: item } : (item as Partial<CalcConfig> | null);
    if (step && typeof step.type === "string" && TYPES.includes(step.type)) out.push(step as CalcConfig);
  }
  return out;
}

/** Average of all values in the last `window` before each point. */
function movingAverage(points: Point[], window: number): Point[] {
  const out: Point[] = [];
  let from = 0;
  let sum = 0;
  let count = 0;
  for (let i = 0; i < points.length; i++) {
    const [t, v] = points[i];
    if (v !== null) {
      sum += v;
      count++;
    }
    while (points[from][0] <= t - window) {
      const old = points[from++][1];
      if (old !== null) {
        sum -= old;
        count--;
      }
    }
    out.push([t, v === null || !count ? null : sum / count]);
  }
  return out;
}

/** Change between neighbouring values, scaled to `per` (e.g. °C per hour). */
function change(points: Point[], per: number): Point[] {
  const out: Point[] = [];
  let last: Point | undefined;
  for (const p of points) {
    if (p[1] === null) {
      out.push([p[0], null]);
      last = undefined;
      continue;
    }
    if (last && p[0] > last[0]) out.push([p[0], ((p[1] - (last[1] as number)) * per) / (p[0] - last[0])]);
    last = p;
  }
  return out;
}

/** Running total of the values. */
function runningSum(points: Point[]): Point[] {
  let total = 0;
  return points.map(([t, v]) => [t, v === null ? null : (total += v)]);
}

/** Area under the curve in "value × hours" (W becomes Wh). A value counts until the next one arrives. */
function integral(points: Point[]): Point[] {
  const out: Point[] = [];
  let total = 0;
  let last: Point | undefined;
  for (const p of points) {
    if (last && last[1] !== null) total += (last[1] * (p[0] - last[0])) / HOUR;
    out.push([p[0], p[1] === null ? null : total]);
    last = p;
  }
  return out;
}

/** Difference to the first value, e.g. "how much since midnight". */
function delta(points: Point[]): Point[] {
  const first = points.find((p) => p[1] !== null)?.[1] ?? 0;
  return points.map(([t, v]) => [t, v === null ? null : v - first]);
}

/** Straight line that fits the values best (least squares). */
function trend(points: Point[]): Point[] {
  const valid = points.filter((p): p is [number, number] => p[1] !== null);
  if (valid.length < 2) return [];
  const t0 = valid[0][0];
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (const [t, v] of valid) {
    const x = (t - t0) / HOUR;
    sx += x;
    sy += v;
    sxx += x * x;
    sxy += x * v;
  }
  const n = valid.length;
  const div = n * sxx - sx * sx;
  const slope = div ? (n * sxy - sx * sy) / div : 0;
  const base = (sy - slope * sx) / n;
  const last = valid[n - 1][0];
  return [
    [t0, base],
    [last, base + (slope * (last - t0)) / HOUR],
  ];
}

export function applyCalc(points: Point[], raw: unknown): Point[] {
  let out = points;
  for (const step of normalizeCalc(raw)) {
    if (!out.length) break;
    switch (step.type) {
      case "moving_average":
        out = movingAverage(out, Math.abs(parseDuration(step.window) ?? HOUR));
        break;
      case "change":
        out = change(out, Math.abs(parseDuration(step.per) ?? HOUR));
        break;
      case "sum":
        out = runningSum(out);
        break;
      case "integral":
        out = integral(out);
        break;
      case "delta":
        out = delta(out);
        break;
      case "trend":
        out = trend(out);
        break;
    }
  }
  return out;
}

const PER_LABEL: Record<number, string> = { 1000: "s", 60_000: "min", 3_600_000: "h", 86_400_000: "d" };

/** Unit after the calculation: "°C" becomes "°C/h" for a change, "W" becomes "Wh" for an integral. */
export function calcUnit(unit: string, raw: unknown): string {
  let out = unit;
  for (const step of normalizeCalc(raw)) {
    if (step.type === "change") {
      const per = Math.abs(parseDuration(step.per) ?? HOUR);
      out = `${out}/${PER_LABEL[per] ?? step.per}`;
    } else if (step.type === "integral") {
      out = `${out}h`;
    }
  }
  return out;
}
