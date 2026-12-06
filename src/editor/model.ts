/**
 * Pure helpers for the visual editor: every change returns a new config object, so the editor
 * and Home Assistant's YAML view always stay in sync. No DOM, easy to test.
 */
import { load } from "js-yaml";
import { translateApex, type ReportItem } from "../apex/translate";

export type RawConfig = Record<string, unknown> & { series?: Array<Record<string, unknown>> };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Removes keys with undefined/empty values so the YAML stays short. */
export function clean<T>(value: T): T {
  if (Array.isArray(value)) return value.map(clean) as T;
  if (!isObj(value)) return value;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    const c = clean(v);
    if (c === undefined || c === "" || (isObj(c) && Object.keys(c).length === 0)) continue;
    out[k] = c;
  }
  return out as T;
}

/** Sets a value at a dotted path ("header.title"); undefined removes it. */
export function setPath(config: RawConfig, path: string, value: unknown): RawConfig {
  const keys = path.split(".");
  const root: RawConfig = { ...config };
  let cur: Record<string, unknown> = root;
  keys.forEach((key, i) => {
    if (i === keys.length - 1) {
      if (value === undefined) delete cur[key];
      else cur[key] = value;
      return;
    }
    cur[key] = isObj(cur[key]) ? { ...(cur[key] as Record<string, unknown>) } : {};
    cur = cur[key] as Record<string, unknown>;
  });
  return clean(root);
}

export function getPath(config: RawConfig, path: string): unknown {
  let cur: unknown = config;
  for (const key of path.split(".")) cur = isObj(cur) ? cur[key] : undefined;
  return cur;
}

export function updateSeries(config: RawConfig, index: number, patch: Record<string, unknown>): RawConfig {
  const series = [...(config.series ?? [])];
  series[index] = clean({ ...series[index], ...patch });
  return { ...config, series };
}

export function addSeries(config: RawConfig, entity = ""): RawConfig {
  return { ...config, series: [...(config.series ?? []), { entity }] };
}

export function removeSeries(config: RawConfig, index: number): RawConfig {
  return { ...config, series: (config.series ?? []).filter((_, i) => i !== index) };
}

export function moveSeries(config: RawConfig, index: number, delta: number): RawConfig {
  const series = [...(config.series ?? [])];
  const target = index + delta;
  if (target < 0 || target >= series.length) return config;
  [series[index], series[target]] = [series[target], series[index]];
  return { ...config, series };
}

export interface ImportResult {
  config?: RawConfig;
  report: ReportItem[];
  error?: string;
}

/** Parses pasted apexcharts-card YAML (or JSON) and translates it, with the report for the user. */
export function importApex(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = load(text);
  } catch (e) {
    return { report: [], error: `Das ist kein gültiges YAML: ${(e as Error).message.split("\n")[0]}` };
  }
  if (!isObj(parsed) || !Array.isArray(parsed.series)) {
    return { report: [], error: "Keine Karten-Konfiguration mit `series` gefunden." };
  }
  const { config, report } = translateApex(parsed);
  config.type = "custom:graphwerk-card";
  return { config: config as RawConfig, report };
}

/** Report for the current config, shown when it still contains apexcharts-card leftovers. */
export function currentReport(config: RawConfig): ReportItem[] {
  return translateApex(config).report.filter((r) => r.status !== "ok" || r.note);
}
