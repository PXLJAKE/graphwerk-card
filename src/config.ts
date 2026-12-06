/**
 * Card configuration. The schema is a superset of the apexcharts-card format,
 * so existing apexcharts-card YAML keeps working after changing the card type.
 */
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
}

export interface SeriesConfig extends SeriesDataConfig {
  name?: string;
  color?: string;
  unit?: string;
  type?: SeriesType;
  curve?: Curve;
  stroke_width?: number;
  stroke_dash?: number;
  opacity?: number;
  /** How far the last value is drawn: to the end of the window, until now, or not at all. */
  extend_to?: "end" | "now" | false;
  float_precision?: number;
  yaxis_id?: string;
  show?: SeriesShowConfig;
}

export interface YAxisConfig {
  id?: string;
  show?: boolean;
  opposite?: boolean;
  /** Number, "auto", or "~10" (soft limit: at least this range, more when the data needs it). */
  min?: number | string;
  max?: number | string;
  decimals?: number;
}

export interface GraphwerkConfig {
  type: string;
  header?: { show?: boolean; title?: string; show_states?: boolean; colorize_states?: boolean };
  graph_span: string;
  span?: SpanConfig;
  now?: { show?: boolean; color?: string; label?: string };
  stacked?: boolean;
  yaxis?: YAxisConfig[];
  all_series_config?: Partial<SeriesConfig>;
  /** Refresh interval for the full history; live states arrive in between anyway. */
  update_interval?: string;
  height?: number;
  series: SeriesConfig[];
}

export class ConfigError extends Error {}

/** Validates a raw card config and returns a normalised copy. Throws ConfigError with a plain-language message. */
export function normalizeConfig(raw: unknown): GraphwerkConfig {
  if (!raw || typeof raw !== "object") {
    throw new ConfigError("Die Konfiguration fehlt oder ist kein Objekt.");
  }
  const cfg = raw as Record<string, unknown>;
  const series = cfg.series;
  if (!Array.isArray(series) || series.length === 0) {
    throw new ConfigError("Bitte mindestens eine Reihe unter `series` mit einer `entity` angeben.");
  }
  const defaults = (cfg.all_series_config ?? {}) as Partial<SeriesConfig>;
  const normalized: SeriesConfig[] = series.map((s, i) => {
    if (!s || typeof s !== "object" || typeof (s as SeriesConfig).entity !== "string" || !(s as SeriesConfig).entity) {
      throw new ConfigError(`Reihe ${i + 1}: \`entity\` fehlt.`);
    }
    const merged = { ...defaults, ...(s as SeriesConfig) };
    if (defaults.show || (s as SeriesConfig).show) merged.show = { ...defaults.show, ...(s as SeriesConfig).show };
    return merged;
  });
  return {
    ...(cfg as unknown as GraphwerkConfig),
    graph_span: typeof cfg.graph_span === "string" ? cfg.graph_span : "24h",
    series: normalized,
  };
}
