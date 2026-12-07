/**
 * apexcharts-card compatibility: translates the parts of an apexcharts-card config that
 * Graphwerk expresses differently, and explains every option in a short report
 * ("übernommen / angepasst / nicht unterstützt"). Used when the card loads a config and
 * by the editor's import button.
 */
type Obj = Record<string, unknown>;

export type ReportStatus = "ok" | "adapted" | "unsupported";

export interface ReportItem {
  path: string;
  status: ReportStatus;
  note?: string;
}

export interface TranslateResult {
  config: Obj;
  report: ReportItem[];
}

const OK = "ok" as const;
const ADAPTED = "adapted" as const;
const UNSUPPORTED = "unsupported" as const;

// Top-level options. A string is the explanation shown to the user.
const MAIN: Record<string, [ReportStatus, string?]> = {
  type: [OK],
  series: [OK],
  graph_span: [OK],
  span: [OK],
  stacked: [OK],
  yaxis: [OK],
  now: [OK],
  header: [OK],
  all_series_config: [OK],
  update_interval: [OK],
  locale: [OK],
  chart_type: [OK],
  apex_config: [OK],
  experimental: [OK],
  show: [OK],
  // Graphwerk-only keys
  height: [OK],
  legend: [OK],
  style: [OK],
  section_mode: [ADAPTED, "Nicht nötig: Graphwerk passt sich in Abschnitts-Ansichten automatisch an."],
  update_delay: [ADAPTED, "Nicht nötig: Graphwerk zeichnet höchstens einmal pro Sekunde neu."],
  cache: [ADAPTED, "Nicht nötig: Graphwerk hat einen eigenen, gemeinsamen Zwischenspeicher."],
  hours_12: [ADAPTED, "Die Uhrzeit folgt dem Format der eingestellten Sprache."],
  brush: [UNSUPPORTED, "Die Zoom-Leiste (brush) kommt in einer späteren Version."],
  layout: [UNSUPPORTED, "Das kompakte Layout kommt in einer späteren Version."],
  color_list: [OK],
  palette: [OK],
  zoom: [OK],
  range_buttons: [OK],
  flow_style: [OK],
  flow_animation: [OK],
  flow_threshold: [OK],
  xy_histograms: [OK],
  xy_density: [OK],
  toolbar: [OK],
  lines: [OK],
  flow_hub: [OK],
  flow_rest: [OK],
};

const SERIES: Record<string, [ReportStatus, string?]> = {
  entity: [OK],
  attribute: [OK],
  name: [OK],
  type: [OK],
  color: [OK],
  unit: [OK],
  curve: [OK],
  stroke_width: [OK],
  stroke_dash: [OK],
  opacity: [OK],
  extend_to: [OK],
  float_precision: [OK],
  yaxis_id: [OK],
  invert: [OK],
  offset: [OK],
  group_by: [OK],
  statistics: [OK],
  transform: [OK, "Experten-Option: JavaScript, läuft wie bei apexcharts-card im Browser."],
  data_generator: [OK, "Experten-Option: JavaScript, läuft wie bei apexcharts-card im Browser. Für Preise und Prognosen geht es oft ohne Code mit data_path."],
  show: [OK],
  color_threshold: [ADAPTED, "Farben wechseln stufenweise an den Schwellen statt als weicher Verlauf."],
  data_path: [OK],
  line_style: [OK],
  compare: [OK],
  fill_raw: [ADAPTED, "Lücken bleiben Lücken; mit group_by.fill lassen sie sich füllen."],
  time_delta: [UNSUPPORTED, "Kommt in einer späteren Version; offset verschiebt die ganze Reihe."],
  min: [OK],
  max: [OK],
  flow: [OK],
  flow_extra: [OK],
  calc: [OK],
  band: [OK],
  panel: [OK],
  header_actions: [UNSUPPORTED, "Aktionen beim Tippen auf Werte kommen in einer späteren Version."],
};

const SERIES_SHOW_UNSUPPORTED: Record<string, string> = {
  datalabels: "Werte an den Punkten kommen in einer späteren Version.",
  in_brush: "Die Zoom-Leiste (brush) kommt in einer späteren Version.",
  as_duration: "Dauer-Anzeige kommt in einer späteren Version.",
  header_color_threshold: "Schwellwert-Farben im Kopf kommen in einer späteren Version.",
};

function isObj(v: unknown): v is Obj {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/** Translates apex_config parts into Graphwerk options; everything else goes into the report. */
function translateApexConfig(apex: Obj, cfg: Obj, report: ReportItem[]): void {
  const chart = isObj(apex.chart) ? apex.chart : {};
  for (const [key, value] of Object.entries(apex)) {
    const path = `apex_config.${key}`;
    if (key === "chart") {
      for (const [ck, cv] of Object.entries(chart)) {
        if (ck === "height" && (typeof cv === "number" || /^\d+(px)?$/.test(String(cv)))) {
          cfg.height ??= parseInt(String(cv), 10);
          report.push({ path: `${path}.height`, status: OK });
        } else if (ck === "stacked" && typeof cv === "boolean") {
          cfg.stacked ??= cv;
          report.push({ path: `${path}.stacked`, status: OK });
        } else {
          report.push({ path: `${path}.${ck}`, status: ADAPTED, note: "Wird ignoriert; Graphwerk regelt Animation, Zoom und Werkzeugleiste selbst." });
        }
      }
    } else if (key === "legend" && isObj(value) && typeof value.show === "boolean") {
      cfg.legend = { ...(isObj(cfg.legend) ? cfg.legend : {}), show: value.show };
      report.push({ path: `${path}.show`, status: OK });
    } else if (key === "stroke" && isObj(value)) {
      const series = cfg.series as Obj[];
      if (typeof value.width === "number") series.forEach((s) => (s.stroke_width ??= value.width));
      if (typeof value.curve === "string") series.forEach((s) => (s.curve ??= value.curve));
      const dash = value.dashArray;
      if (typeof dash === "number") series.forEach((s) => (s.stroke_dash ??= dash));
      if (Array.isArray(dash)) series.forEach((s, i) => typeof dash[i] === "number" && dash[i] > 0 && (s.stroke_dash ??= dash[i]));
      report.push({ path, status: OK });
    } else if (key === "colors" && Array.isArray(value)) {
      (cfg.series as Obj[]).forEach((s, i) => (s.color ??= value[i % value.length]));
      report.push({ path, status: OK });
    } else if (key === "yaxis" && (isObj(value) || Array.isArray(value))) {
      const list = Array.isArray(value) ? value : [value];
      if (!Array.isArray(cfg.yaxis)) {
        cfg.yaxis = list.filter(isObj).map((y) => ({ min: y.min, max: y.max, opposite: y.opposite, decimals: y.decimalsInFloat }));
      }
      report.push({ path, status: ADAPTED, note: "Grenzen und Seite übernommen; besser direkt unter yaxis angeben." });
    } else if (key === "fill") {
      report.push({ path, status: ADAPTED, note: "Flächen haben in Graphwerk immer einen sanften Verlauf." });
    } else if (key === "grid" || key === "markers" || key === "dataLabels" || key === "tooltip" || key === "xaxis" || key === "plotOptions" || key === "states") {
      report.push({ path, status: ADAPTED, note: "Wird ignoriert; Graphwerk gestaltet das passend zum Home-Assistant-Design." });
    } else {
      report.push({ path, status: UNSUPPORTED, note: "ApexCharts-eigene Option ohne Gegenstück." });
    }
  }
}

export function translateApex(raw: Obj): TranslateResult {
  const report: ReportItem[] = [];
  const cfg: Obj = { ...raw };
  if (typeof cfg.type === "string" && cfg.type.includes("apexcharts-card")) {
    cfg.type = "custom:graphwerk-card";
    report.push({ path: "type", status: ADAPTED, note: "Kartentyp auf custom:graphwerk-card umgestellt." });
  }
  cfg.series = Array.isArray(raw.series) ? raw.series.map((s) => (isObj(s) ? { ...s } : s)) : raw.series;

  for (const key of Object.keys(raw)) {
    const known = MAIN[key];
    if (!known) report.push({ path: key, status: UNSUPPORTED, note: "Unbekannte Option." });
    else if (known[0] !== OK) report.push({ path: key, status: known[0], note: known[1] });
  }

  // chart_type
  if (raw.chart_type === "scatter") {
    report.push({ path: "chart_type", status: ADAPTED, note: "Wird als Linie gezeichnet; Streudiagramme kommen in einer späteren Version." });
    delete cfg.chart_type;
  } else if (raw.chart_type === "radialBar") {
    report.push({ path: "chart_type", status: ADAPTED, note: "radialBar heißt in Graphwerk gauge (Ringe)." });
    cfg.chart_type = "gauge";
  }

  // experimental.*
  if (isObj(raw.experimental)) {
    for (const [key, value] of Object.entries(raw.experimental)) {
      if (key === "color_threshold") report.push({ path: "experimental.color_threshold", status: OK, note: "In Graphwerk ohne experimental-Schalter verfügbar." });
      else if (key === "hidden_by_default") report.push({ path: "experimental.hidden_by_default", status: OK });
      else if (key === "disable_config_validation") report.push({ path: "experimental.disable_config_validation", status: ADAPTED, note: "Nicht nötig." });
      else if (key === "brush") report.push({ path: "experimental.brush", status: UNSUPPORTED, note: "Die Zoom-Leiste (brush) kommt in einer späteren Version." });
      else report.push({ path: `experimental.${key}`, status: UNSUPPORTED, note: `Unbekannte Option (${String(value)}).` });
    }
    delete cfg.experimental;
  }

  // show.*
  if (isObj(raw.show)) {
    for (const key of Object.keys(raw.show)) {
      if (key !== "loading") report.push({ path: `show.${key}`, status: ADAPTED, note: "Wird ignoriert." });
    }
  }

  // series
  if (Array.isArray(cfg.series)) {
    (cfg.series as unknown[]).forEach((s, i) => {
      if (!isObj(s)) return;
      for (const key of Object.keys(s)) {
        const known = SERIES[key];
        const path = `series[${i}].${key}`;
        if (!known) report.push({ path, status: UNSUPPORTED, note: "Unbekannte Option." });
        else if (known[0] !== OK || known[1]) report.push({ path, status: known[0], note: known[1] });
      }
      if (isObj(s.show)) {
        for (const key of Object.keys(s.show)) {
          const note = SERIES_SHOW_UNSUPPORTED[key];
          if (note) report.push({ path: `series[${i}].show.${key}`, status: UNSUPPORTED, note });
        }
      }
    });
  }

  if (isObj(raw.apex_config)) {
    translateApexConfig(raw.apex_config, cfg, report);
    delete cfg.apex_config;
  }
  return { config: cfg, report };
}
