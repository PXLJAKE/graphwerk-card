/**
 * Card configuration. The schema is a superset of the apexcharts-card format,
 * so existing apexcharts-card YAML keeps working after changing the card type.
 */
import type { SeriesDataConfig } from "./data/series";
import type { SpanConfig } from "./data/span";

export interface SeriesConfig extends SeriesDataConfig {
  name?: string;
  color?: string;
  unit?: string;
  type?: "line" | "area" | "column";
}

export interface GraphwerkConfig {
  type: string;
  header?: { show?: boolean; title?: string };
  graph_span?: string;
  span?: SpanConfig;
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
  const normalized: SeriesConfig[] = series.map((s, i) => {
    if (!s || typeof s !== "object" || typeof (s as SeriesConfig).entity !== "string" || !(s as SeriesConfig).entity) {
      throw new ConfigError(`Reihe ${i + 1}: \`entity\` fehlt.`);
    }
    return { ...(s as SeriesConfig) };
  });
  return {
    ...(cfg as unknown as GraphwerkConfig),
    graph_span: typeof cfg.graph_span === "string" ? cfg.graph_span : "24h",
    series: normalized,
  };
}
