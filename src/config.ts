/**
 * Card configuration. The schema is a superset of the apexcharts-card format,
 * so existing apexcharts-card YAML keeps working after changing the card type.
 */
import { translateApex, type ReportItem } from "./apex/translate";
import type { SeriesDataConfig } from "./data/series";
import type { SpanConfig } from "./data/span";

export type SeriesType = "line" | "area" | "column";
export type Curve = "smooth" | "straight" | "stepline";

export interface SeriesShowConfig {
  in_legend?: boolean;
  legend_value?: boolean;
  in_header?: boolean | "raw" | "before_now" | "after_now";
  in_chart?: boolean;
  hidden_by_default?: boolean;
  name_in_header?: boolean;
  /** Marks the highest and lowest value in the chart: true (both), "min" or "max". */
  extremas?: boolean | string;
  /** Draws a thin line at the average of the visible values. */
  average?: boolean;
}

export interface ColorThreshold {
  value: number;
  color: string;
}

export interface SeriesConfig extends SeriesDataConfig {
  /** Colour changes when the value reaches a threshold (e.g. green below 20 ct, red above 35 ct). */
  color_threshold?: ColorThreshold[];
  name?: string;
  color?: string;
  unit?: string;
  type?: SeriesType;
  curve?: Curve;
  stroke_width?: number;
  stroke_dash?: number;
  /** solid (default), dashed or dotted. Simpler than stroke_dash. */
  line_style?: "solid" | "dashed" | "dotted";
  /** Also draws the same series from an earlier period, pale and dashed: "1d" = yesterday, "7d" = last week. */
  compare?: string;
  opacity?: number;
  /** How far the last value is drawn: to the end of the window, until now, or not at all. */
  extend_to?: "end" | "now" | false;
  float_precision?: number;
  yaxis_id?: string;
  show?: SeriesShowConfig;
  /** Only for chart_type "mirror": draw this series above or below the zero line. */
  side?: "top" | "bottom";
  /** Only for chart_type "gauge": start and end of the ring (default 0 to 100 % or the next round number). */
  min?: number;
  max?: number;
  /** Pale band between the lowest and highest value of each time step (needs group_by or statistics for the step size). */
  band?: boolean;
  /** Chart area this series is drawn in: 1 (default) is the top one, 2 the one below, and so on. They share the time axis. */
  panel?: number;
  /** Only for chart_type "flow": "in" = source, "out" = consumer. Without it the sign of the value decides. */
  flow?: "in" | "out";
  /**
   * Only for chart_type "flow" with circles: more values shown in the circle below the live value,
   * e.g. today's energy or the battery level. An entity id, or { entity, attribute, label, unit, float_precision }.
   */
  flow_extra?: Array<string | FlowExtra>;
}

export interface FlowExtra {
  entity: string;
  attribute?: string;
  /** Short text or arrow in front of the value, e.g. "↓" or "today". */
  label?: string;
  unit?: string;
  float_precision?: number;
}

export type ChartType = "line" | "pie" | "donut" | "mirror" | "gauge" | "ranking" | "histogram" | "heatmap" | "xy" | "flow";
export type StyleName = "modern" | "minimal" | "energy";

export interface YAxisConfig {
  id?: string;
  show?: boolean;
  opposite?: boolean;
  /** Number, "auto", or "~10" (soft limit: at least this range, more when the data needs it). */
  min?: number | string;
  max?: number | string;
  decimals?: number;
}

/** Horizontal line at a fixed value, e.g. a price limit or the frost point. */
export interface LimitLine {
  value: number;
  label?: string;
  color?: string;
  yaxis_id?: string;
}

export interface GraphwerkConfig {
  type: string;
  header?: { show?: boolean; title?: string; show_states?: boolean; colorize_states?: boolean };
  graph_span: string;
  span?: SpanConfig;
  now?: { show?: boolean; color?: string; label?: string };
  /**
   * line (default; series can be line, area or column), pie, donut, mirror (e.g. import above, export below),
   * gauge (rings), ranking (sorted bars), histogram (how often which value), heatmap (hour by day),
   * xy (first series against the others) or flow (sources on the left, consumers on the right).
   */
  chart_type?: ChartType;
  /** Look of the chart: modern (default), minimal or energy. */
  style?: StyleName;
  stacked?: boolean;
  yaxis?: YAxisConfig[];
  all_series_config?: Partial<SeriesConfig>;
  /** Refresh interval for the full history; live states arrive in between anyway. */
  update_interval?: string;
  height?: number;
  legend?: { show?: boolean };
  /** Language for numbers and dates; default: the Home Assistant language. */
  locale?: string;
  /** Default colours in order, used for series without their own colour. */
  color_list?: string[];
  /** Ready-made colour set: modern, energy, muted, ocean, sunset, forest, pastel, accessible. */
  palette?: string;
  /** Only for chart_type "flow": label of the node in the middle and of the unlisted remainder. */
  flow_hub?: string;
  flow_rest?: string;
  /** Only for chart_type "flow": bands (default) or circles with moving dots. `flow_animation: false` stops the dots. */
  flow_style?: "bands" | "circles";
  flow_animation?: boolean;
  /** Only for chart_type "flow": values up to this size count as "nothing flows" (no dots, dashed circle). Default 0. */
  flow_threshold?: number;
  /** Only for chart_type "xy": small histograms above and to the right, and a coloured density behind the dots. */
  xy_histograms?: boolean;
  xy_density?: boolean;
  /** Buttons on the card: zoom in, zoom out, reset and save as image. Turns zooming on. */
  toolbar?: boolean;
  /** Zoom with Ctrl + mouse wheel or two fingers, drag to move, double-click to reset. */
  zoom?: boolean;
  /**
   * Buttons above the chart: earlier / later, and with a list (e.g. [24h, 7d, 30d]) a quick choice of the time range.
   * `true` shows only the arrows.
   */
  range_buttons?: boolean | string[];
  /** Horizontal limit lines. */
  lines?: LimitLine[];
  series: SeriesConfig[];
  /** Notes on how apexcharts-card options were taken over (not part of the YAML). */
  readonly _report?: ReportItem[];
}

export class ConfigError extends Error {}

/** apexcharts-card accepted hex colours without "#" ("4DD0E1"); browsers and ECharts do not. */
export function normalizeColor<T>(color: T): T {
  return (typeof color === "string" && /^([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color) ? `#${color}` : color) as T;
}

/** Validates a raw card config and returns a normalised copy. Throws ConfigError with a plain-language message. */
export function normalizeConfig(raw: unknown): GraphwerkConfig {
  if (!raw || typeof raw !== "object") {
    throw new ConfigError("Die Konfiguration fehlt oder ist kein Objekt.");
  }
  const { config: cfg, report } = translateApex(raw as Record<string, unknown>);
  // A series that was just added in the editor and has no fields yet is skipped.
  const series = Array.isArray(cfg.series) ? cfg.series.filter((s) => !(s && typeof s === "object" && Object.keys(s).length === 0)) : cfg.series;
  if (!Array.isArray(series) || series.length === 0) {
    throw new ConfigError("Bitte mindestens eine Reihe unter `series` mit einer `entity` angeben.");
  }
  const defaults = (cfg.all_series_config ?? {}) as Partial<SeriesConfig>;
  const normalized: SeriesConfig[] = series.map((s, i) => {
    if (!s || typeof s !== "object" || typeof (s as SeriesConfig).entity !== "string" || !(s as SeriesConfig).entity) {
      throw new ConfigError(`Reihe ${i + 1}: \`entity\` fehlt.`);
    }
    const merged = { ...defaults, ...(s as SeriesConfig) };
    if (merged.color) merged.color = normalizeColor(merged.color);
    // Units like " W" (apexcharts-card users added the space themselves) are trimmed; Graphwerk adds its own spacing.
    if (typeof merged.unit === "string") merged.unit = merged.unit.trim();
    if (defaults.show || (s as SeriesConfig).show) merged.show = { ...defaults.show, ...(s as SeriesConfig).show };
    // apexcharts-card had color_threshold under experimental; it is a normal option here.
    if (Array.isArray(merged.color_threshold)) {
      merged.color_threshold = merged.color_threshold
        .filter((t) => t && typeof t.value === "number" && typeof t.color === "string")
        .map((t) => ({ ...t, color: normalizeColor(t.color) }))
        .sort((a, b) => a.value - b.value);
    }
    return merged;
  });
  const now = cfg.now as GraphwerkConfig["now"];
  return {
    ...(cfg as unknown as GraphwerkConfig),
    ...(now?.color ? { now: { ...now, color: normalizeColor(now.color) } } : {}),
    ...(Array.isArray(cfg.color_list) ? { color_list: cfg.color_list.map(normalizeColor) } : {}),
    ...(Array.isArray(cfg.lines)
      ? {
          lines: (cfg.lines as LimitLine[])
            .filter((l) => l && typeof l === "object" && Number.isFinite(Number(l.value)))
            .map((l) => ({ ...l, value: Number(l.value), ...(l.color ? { color: normalizeColor(l.color) } : {}) })),
        }
      : {}),
    graph_span: typeof cfg.graph_span === "string" ? cfg.graph_span : "24h",
    series: normalized,
    _report: report,
  };
}
