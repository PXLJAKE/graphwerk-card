import { pointsFromAttribute, type DataPathConfig } from "./attribute";
import { applyCalc } from "./calc";
import { DataCache } from "./cache";
import { parseDuration } from "./duration";
import { groupPoints, type GroupByConfig } from "./group";
import { fetchHistory } from "./history";
import { compileGenerator, compileTransform } from "./script";
import { fetchStatistics, type StatisticsConfig } from "./statistics";
import { toNumber, type HassLike, type Point } from "./types";

/** The part of a series config that decides which data is loaded. */
export interface SeriesDataConfig {
  entity: string;
  attribute?: string;
  statistics?: StatisticsConfig;
  data_path?: DataPathConfig;
  group_by?: GroupByConfig;
  /** Shows older data in the current window, e.g. "-1d" draws yesterday on top of today. */
  offset?: string;
  invert?: boolean;
  /**
   * Calculation without code: moving_average, change (per hour), sum, integral, delta or trend.
   * Short form `calc: change`, with options `calc: { type: moving_average, window: 30min }`, or a list.
   */
  calc?: unknown;
  /** Expert: JavaScript returning [[time, value], …] (apexcharts-card compatible). */
  data_generator?: string;
  /** Expert: JavaScript converting each raw value `x` to a number (apexcharts-card compatible). */
  transform?: string;
}

const cache = new DataCache<Point[]>();
const MINUTE = 60_000;

async function generate(hass: HassLike, cfg: SeriesDataConfig, start: number, end: number): Promise<Point[]> {
  const result = await compileGenerator(cfg.data_generator!)(hass.states[cfg.entity], new Date(start), new Date(end), hass);
  if (!Array.isArray(result)) throw new Error("data_generator muss eine Liste [[Zeit, Wert], …] zurückgeben.");
  return pointsFromAttribute({ state: "", attributes: { list: result } }, { attribute: "list" });
}

function source(hass: HassLike, cfg: SeriesDataConfig, start: number, end: number): Promise<Point[]> {
  if (cfg.data_generator) return generate(hass, cfg, start, end);
  if (cfg.data_path) return Promise.resolve(pointsFromAttribute(hass.states[cfg.entity], cfg.data_path));
  // Round to the minute so cards rendered a few seconds apart share the request.
  const s = Math.floor(start / MINUTE) * MINUTE;
  const e = Math.ceil(end / MINUTE) * MINUTE;
  if (cfg.statistics) {
    const st = cfg.statistics;
    const key = `stat|${cfg.entity}|${st.type}|${st.period}|${st.align}|${s}|${e}`;
    return cache.get(key, () => fetchStatistics(hass, cfg.entity, s, e, st));
  }
  const key = `hist|${cfg.entity}|${cfg.attribute ?? ""}|${cfg.transform ?? ""}|${s}|${e}`;
  const transform = cfg.transform ? transformer(hass, cfg.transform) : undefined;
  return cache.get(key, () => fetchHistory(hass, cfg.entity, s, e, cfg.attribute, transform));
}

function transformer(hass: HassLike, code: string) {
  const fn = compileTransform(code);
  return (raw: unknown, row: unknown) => toNumber(fn(raw, hass, row));
}

/** Loads, groups and shifts the data of one series for the window [start, end]. */
export async function loadSeries(hass: HassLike, cfg: SeriesDataConfig, start: number, end: number): Promise<Point[]> {
  const offset = parseDuration(cfg.offset) ?? 0;
  // offset "-1d": load the day before and draw it on top of today.
  let points = await source(hass, cfg, start + offset, end + offset);
  if (offset) points = points.map(([t, v]) => [t - offset, v]);
  points = groupPoints(points, start, end, cfg.group_by);
  if (cfg.invert) points = points.map(([t, v]) => [t, v === null ? null : -v]);
  return cfg.calc ? applyCalc(points, cfg.calc) : points;
}

/**
 * Adds the current state as newest point when it is newer than the loaded data, so the chart
 * stays live without reloading history. Returns the same array when nothing changed.
 */
export function appendLive(points: Point[], hass: HassLike, cfg: SeriesDataConfig): Point[] {
  if (cfg.data_path || cfg.data_generator || cfg.statistics || cfg.offset || cfg.calc || (cfg.group_by?.func && cfg.group_by.func !== "raw")) return points;
  const entity = hass.states[cfg.entity];
  if (!entity?.last_updated) return points;
  const time = Date.parse(entity.last_updated);
  const last = points[points.length - 1];
  if (Number.isNaN(time) || (last && last[0] >= time)) return points;
  const raw = cfg.attribute ? entity.attributes[cfg.attribute] : entity.state;
  let value = cfg.transform ? transformer(hass, cfg.transform)(raw, entity) : toNumber(raw);
  if (cfg.invert && value !== null) value = -value;
  if (cfg.attribute && last && last[1] === value) return points;
  return [...points, [time, value]];
}

/** For tests. */
export function clearSeriesCache(): void {
  cache.clear();
}

/** Current value of a series as shown in the header: state or attribute, with transform and invert applied. */
export function currentValue(hass: HassLike, cfg: SeriesDataConfig): number | null {
  const entity = hass.states[cfg.entity];
  if (!entity) return null;
  const raw = cfg.attribute ? entity.attributes[cfg.attribute] : entity.state;
  const value = cfg.transform ? transformer(hass, cfg.transform)(raw, entity) : toNumber(raw);
  return cfg.invert && value !== null ? -value : value;
}
