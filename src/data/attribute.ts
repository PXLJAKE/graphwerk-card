import { toNumber, type HassEntity, type Point } from "./types";

/**
 * Reads time series that integrations store in an attribute, e.g. electricity prices
 * (Tibber, Nordpool, EPEX) or PV forecasts (Solcast, Forecast.Solar). No JavaScript needed.
 */
export interface DataPathConfig {
  /** Attribute holding the list. Dots go deeper: "forecast.today". */
  attribute: string;
  /** Key of the timestamp in each entry. Detected automatically when missing. */
  time?: string;
  /** Key of the value in each entry. Detected automatically when missing. */
  value?: string;
  /** Multiplies every value, e.g. 100 for EUR → ct or 1000 for kW → W. */
  multiply?: number;
}

const TIME_KEYS = ["start", "startsAt", "start_time", "starts_at", "period_start", "datetime", "time", "from", "date", "hour", "x"];
const VALUE_KEYS = ["value", "price", "total", "pv_estimate", "power", "energy", "y"];

function dig(source: unknown, path: string): unknown {
  let cur = source;
  for (const key of path.split(".")) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[key];
  }
  return cur;
}

function toTime(value: unknown): number | null {
  if (typeof value === "number") return value < 1e12 ? value * 1000 : value; // seconds or ms
  if (typeof value === "string") {
    const t = Date.parse(value);
    return Number.isNaN(t) ? null : t;
  }
  if (value instanceof Date) return value.getTime();
  return null;
}

function pick(entry: Record<string, unknown>, wanted: string | undefined, candidates: string[]): unknown {
  if (wanted) return dig(entry, wanted);
  for (const key of candidates) if (key in entry) return entry[key];
  return undefined;
}

/** Extracts points from an attribute list. Supports [[time, value], …] and [{time, value}, …]. */
export function pointsFromAttribute(entity: HassEntity | undefined, cfg: DataPathConfig): Point[] {
  const list = dig(entity?.attributes, cfg.attribute);
  if (!Array.isArray(list)) return [];
  const factor = cfg.multiply ?? 1;
  const points: Point[] = [];
  for (const entry of list) {
    let rawTime: unknown;
    let rawValue: unknown;
    if (Array.isArray(entry)) {
      [rawTime, rawValue] = entry;
    } else if (entry && typeof entry === "object") {
      rawTime = pick(entry as Record<string, unknown>, cfg.time, TIME_KEYS);
      rawValue = pick(entry as Record<string, unknown>, cfg.value, VALUE_KEYS);
    }
    const time = toTime(rawTime);
    if (time === null) continue;
    const value = toNumber(rawValue);
    points.push([time, value === null ? null : value * factor]);
  }
  return points.sort((a, b) => a[0] - b[0]);
}

/** Lists attributes that look like a time series, for the editor ("show future values"). */
export function findSeriesAttributes(entity: HassEntity | undefined): string[] {
  if (!entity) return [];
  return Object.entries(entity.attributes)
    .filter(([key, value]) => Array.isArray(value) && value.length > 1 && pointsFromAttribute(entity, { attribute: key }).length > 1)
    .map(([key]) => key);
}
