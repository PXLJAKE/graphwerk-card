import { parseDuration } from "./duration";
import type { Point } from "./types";

export type GroupFunc = "raw" | "avg" | "min" | "max" | "sum" | "first" | "last" | "median" | "delta" | "diff";

export interface GroupByConfig {
  func?: GroupFunc;
  duration?: string;
  /** What to do with empty buckets: keep a gap (null), repeat the last value (last, default) or use 0 (zero). */
  fill?: "null" | "last" | "zero";
  start_with_last?: boolean;
}

function aggregate(values: number[], func: GroupFunc): number | null {
  if (values.length === 0) return null;
  switch (func) {
    case "min":
      return Math.min(...values);
    case "max":
      return Math.max(...values);
    case "sum":
      return values.reduce((a, b) => a + b, 0);
    case "first":
      return values[0];
    case "last":
      return values[values.length - 1];
    case "median": {
      const s = [...values].sort((a, b) => a - b);
      const mid = Math.floor(s.length / 2);
      return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
    }
    case "delta":
      return Math.max(...values) - Math.min(...values);
    case "diff":
      return values[values.length - 1] - values[0];
    default:
      return values.reduce((a, b) => a + b, 0) / values.length;
  }
}

/**
 * Groups points into fixed buckets (e.g. one value per hour). Each result point sits at the
 * start of its bucket. Buckets are aligned to local midnight, so "1d" means calendar days.
 */
export function groupPoints(points: Point[], start: number, end: number, cfg: GroupByConfig | undefined): Point[] {
  const func = cfg?.func ?? "raw";
  if (func === "raw") return points;
  const size = parseDuration(cfg?.duration ?? "1h");
  if (!size || size <= 0) return points;

  const midnight = new Date(start);
  midnight.setHours(0, 0, 0, 0);
  const origin = midnight.getTime();
  const first = origin + Math.floor((start - origin) / size) * size;

  const buckets: number[][] = [];
  const count = Math.max(1, Math.ceil((end - first) / size));
  for (let i = 0; i < count; i++) buckets.push([]);

  let lastBefore: number | null = null;
  for (const [t, v] of points) {
    if (v === null) continue;
    if (t < first) {
      lastBefore = v;
      continue;
    }
    const i = Math.floor((t - first) / size);
    if (i >= 0 && i < count) buckets[i].push(v);
  }

  const result: Point[] = [];
  let previous: number | null = lastBefore;
  for (let i = 0; i < count; i++) {
    const values = buckets[i];
    if (cfg?.start_with_last && previous !== null && values.length > 0) values.unshift(previous);
    let value = aggregate(values, func);
    if (value === null) {
      // Default "last" like apexcharts-card: an hour without change keeps the previous value.
      const fill = cfg?.fill ?? "last";
      // Hours that have not started yet stay empty instead of repeating the newest value.
      if (first + i * size > Date.now()) value = null;
      else if (fill === "last") value = previous;
      else if (fill === "zero") value = 0;
    }
    if (values.length) previous = values[values.length - 1];
    result.push([first + i * size, value]);
  }
  return result;
}
