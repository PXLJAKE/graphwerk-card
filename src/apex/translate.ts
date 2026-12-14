/**
 * apexcharts-card compatibility: translates the parts of an apexcharts-card config that
 * Graphwerk expresses differently, and explains every option in a short report
 * ("übernommen / angepasst / nicht unterstützt"). Used when the card loads a config and
 * by the editor's import button.
 */
import { parseDuration } from "../data/duration";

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
  // Handled below, because the note depends on the value.
  layout: [OK],
  range_selector: [OK],
  // New in apexcharts-card 3.0
  modern_tooltip: [ADAPTED, "Nicht nötig: der Tooltip von Graphwerk zeigt immer alle Reihen zum Zeitpunkt unter dem Zeiger."],
  downsample: [ADAPTED, "Nicht nötig: Graphwerk dünnt lange Reihen automatisch aus und zeigt beim Zoomen wieder alle Punkte."],
  sync: [UNSUPPORTED, "Gekoppelte Karten (gemeinsamer Zeiger und Zoom) kommen in einer späteren Version."],
  energy_date_selection: [UNSUPPORTED, "Die Datumsauswahl des Energie-Dashboards kommt in einer späteren Version; bis dahin gilt graph_span."],
  chart_id: [UNSUPPORTED, "Reihen über Knöpfe in anderen Karten ein- und ausblenden kommt in einer späteren Version."],
  config_templates: [UNSUPPORTED, "Vorlagen (apexcharts_card_templates) werden nicht gelesen; bitte die Optionen direkt in die Karte schreiben."],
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
  // New in apexcharts-card 3.0
  id: [OK],
  z_index: [ADAPTED, "Wird ignoriert; Reihen werden in der Reihenfolge der Liste gezeichnet, die letzte liegt vorn."],
  stack_group: [UNSUPPORTED, "Mehrere getrennte Stapel kommen in einer späteren Version; mit stacked gibt es einen gemeinsamen Stapel."],
  state_map: [UNSUPPORTED, "Zustands-Zeitleisten kommen in einer späteren Version."],
  range: [OK],
};

// Header options of apexcharts-card 3.0 that only change the look of the header.
const HEADER_IGNORED = ["icon", "floating", "states_align", "position", "mode", "size", "standard_format"];
const HEADER_ACTIONS = ["title_actions", "tap_action", "hold_action", "double_tap_action", "disable_actions"];

// Calendar presets of range_selector and the rolling range that comes closest.
const PRESET_RANGES: Record<string, string> = { today: "24h", this_week: "7d", this_month: "30d", this_year: "365d" };

const SERIES_SHOW_IGNORED = ["in_tooltip", "highlight_on_hover", "null_in_header", "zero_in_header", "offset_in_name", "unit", "header_stats_color", "header_compare", "tooltip_compare"];

const SERIES_SHOW_UNSUPPORTED: Record<string, string> = {
  header_stats: "Kennzahlen unter dem Wert im Kopf kommen in einer späteren Version.",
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

const CODE = /^\s*(\[\[\[|EVAL:)/;
// These two are JavaScript by design and run as in apexcharts-card.
const CODE_ALLOWED = new Set(["transform", "data_generator"]);

/**
 * Deep copy without option values that are JavaScript (`[[[ ... ]]]` or `EVAL:`). Graphwerk does not
 * run code in options, so such a value is dropped and the option falls back to its default.
 */
function withoutCode(value: unknown, path: string, report: ReportItem[]): unknown {
  if (typeof value === "string" && CODE.test(value)) {
    report.push({ path, status: UNSUPPORTED, note: "JavaScript in Optionen ([[[ ... ]]] oder EVAL:) wird nicht ausgeführt; es gilt der Standardwert. Für berechnete Werte gibt es transform, data_generator und calc." });
    return undefined;
  }
  if (Array.isArray(value)) return value.map((v, i) => withoutCode(v, `${path}[${i}]`, report)).filter((v) => v !== undefined);
  if (isObj(value)) {
    const out: Obj = {};
    for (const [key, v] of Object.entries(value)) {
      const child = CODE_ALLOWED.has(key) ? v : withoutCode(v, path ? `${path}.${key}` : key, report);
      if (child !== undefined) out[key] = child;
    }
    return out;
  }
  return value;
}

/** apexcharts-card 3.0 `compare` (true, a number, "-1y" or a list) as the one earlier period Graphwerk draws. */
function translateCompare(value: unknown, span: string, path: string, report: ReportItem[]): string | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  let result: string | undefined;
  if (first === true || first === 1) result = span;
  else if (typeof first === "number" && first > 1) result = span;
  else if (typeof first === "string" && parseDuration(first.replace(/^[+-]/, ""))) result = first.replace(/^[+-]/, "");
  if (result === value) return result;
  if (!result) report.push({ path, status: UNSUPPORTED, note: "Dieser Vergleich wird nicht verstanden; compare erwartet einen Zeitraum wie 1d, 7d oder 1y." });
  else if ((Array.isArray(value) && value.length > 1) || (typeof first === "number" && first > 1)) report.push({ path, status: ADAPTED, note: `Graphwerk zeichnet einen Vergleichszeitraum; übernommen wurde ${result}.` });
  else report.push({ path, status: ADAPTED, note: `Als compare: ${result} übernommen.` });
  return result;
}

/** Series options that apexcharts-card 3.0 writes differently. Also used for all_series_config. */
function translateSeries(s: Obj, path: string, span: string, report: ReportItem[]): void {
  if (s.curve === "monotoneCubic") {
    s.curve = "smooth";
    report.push({ path: `${path}.curve`, status: ADAPTED, note: "monotoneCubic heißt in Graphwerk smooth (schwingt ebenfalls nicht über)." });
  }
  if (s.type === "rangeArea") {
    delete s.type;
    if (!isObj(s.range) && (isObj(s.statistics) || isObj(s.group_by))) {
      s.band = true;
      report.push({ path: `${path}.type`, status: ADAPTED, note: "rangeArea wird als Linie mit Band zwischen kleinstem und größtem Wert je Zeitschritt gezeichnet (band: true)." });
    } else {
      report.push({ path: `${path}.type`, status: UNSUPPORTED, note: "Ein Band aus zwei eigenen Quellen (range) oder aus data_generator kommt in einer späteren Version; die Reihe wird als Linie gezeichnet." });
    }
    delete s.range;
  } else if (s.type === "candlestick") {
    delete s.type;
    report.push({ path: `${path}.type`, status: UNSUPPORTED, note: "Kerzen-Diagramme kommen in einer späteren Version; die Reihe wird als Linie gezeichnet." });
  }
  if ("compare" in s) {
    const compare = translateCompare(s.compare, span, `${path}.compare`, report);
    if (compare) s.compare = compare;
    else delete s.compare;
  }
  if (typeof s.offset === "string" && /^[+-]?\d*span$/.test(s.offset.trim())) {
    const match = /^([+-]?)(\d*)span$/.exec(s.offset.trim())!;
    const one = parseDuration(span);
    if (one) {
      s.offset = `${match[1]}${Number(match[2] || 1) * one}ms`;
      report.push({ path: `${path}.offset`, status: ADAPTED, note: `"span" wurde durch den Zeitraum der Karte (${span}) ersetzt.` });
    }
  }
  if (isObj(s.show)) {
    const show = { ...s.show };
    s.show = show;
    if (Array.isArray(show.chart_stats)) {
      const stats = show.chart_stats.map(String);
      const hasMin = stats.includes("min");
      const hasMax = stats.includes("max");
      if (stats.includes("avg") || stats.includes("time_avg")) show.average ??= true;
      if (hasMin || hasMax) show.extremas ??= hasMin && hasMax ? true : hasMin ? "min" : "max";
      const rest = stats.filter((x) => !["avg", "time_avg", "min", "max"].includes(x));
      report.push({
        path: `${path}.show.chart_stats`,
        status: ADAPTED,
        note: `Durchschnitt wird als Linie gezeichnet (show.average), Tiefst- und Höchstwert als Markierung (show.extremas).${rest.length ? ` Nicht übernommen: ${rest.join(", ")}.` : ""}`,
      });
      delete show.chart_stats;
    }
    for (const key of Object.keys(show)) {
      const note = SERIES_SHOW_UNSUPPORTED[key];
      if (note) report.push({ path: `${path}.show.${key}`, status: UNSUPPORTED, note });
      else if (SERIES_SHOW_IGNORED.includes(key)) report.push({ path: `${path}.show.${key}`, status: ADAPTED, note: "Wird ignoriert." });
    }
  }
}

/** range_selector of apexcharts-card 3.0 as Graphwerk range buttons. */
function translateRangeSelector(selector: unknown, cfg: Obj, report: ReportItem[]): void {
  const presets = isObj(selector) && Array.isArray(selector.presets) ? selector.presets : [];
  const ranges: string[] = [];
  const skipped: string[] = [];
  let calendar = false;
  for (const entry of presets) {
    const name = typeof entry === "string" ? entry : isObj(entry) && typeof entry.name === "string" ? entry.name : "";
    const rolling = /^last_(.+)$/.exec(name)?.[1];
    const preset = Object.hasOwn(PRESET_RANGES, name) ? PRESET_RANGES[name] : undefined;
    const range = rolling && parseDuration(rolling) ? rolling : preset;
    if (preset) calendar = true;
    if (range) {
      if (!ranges.includes(range)) ranges.push(range);
    } else if (name) skipped.push(name);
  }
  cfg.range_buttons ??= ranges.length ? ranges : true;
  const notes = ["Als Zeitraum-Knöpfe (range_buttons) mit Vor- und Zurück-Pfeilen übernommen."];
  if (calendar) notes.push("Kalender-Zeiträume wie this_week werden zu gleitenden Zeiträumen (7d).");
  if (skipped.length) notes.push(`Nicht übernommen: ${skipped.join(", ")}.`);
  if (isObj(selector) && selector.compare !== undefined) notes.push("Die Vergleichs-Auswahl entfällt; ein fester Vergleich geht je Reihe mit compare.");
  report.push({ path: "range_selector", status: ADAPTED, note: notes.join(" ") });
  delete cfg.range_selector;
}

export function translateApex(input: Obj): TranslateResult {
  const report: ReportItem[] = [];
  // apex_config is copied as it is: its keys are reported one by one further down.
  const { apex_config: apexConfig, ...rest } = input;
  const raw = withoutCode(rest, "", report) as Obj;
  if (apexConfig !== undefined) raw.apex_config = apexConfig;
  const cfg: Obj = { ...raw };
  if (typeof cfg.type === "string" && cfg.type.includes("apexcharts-card")) {
    cfg.type = "custom:graphwerk-card";
    report.push({ path: "type", status: ADAPTED, note: "Kartentyp auf custom:graphwerk-card umgestellt." });
  }
  cfg.series = Array.isArray(raw.series) ? raw.series.map((s) => (isObj(s) ? { ...s } : s)) : raw.series;
  const span = typeof raw.graph_span === "string" && parseDuration(raw.graph_span) ? raw.graph_span : "24h";

  for (const key of Object.keys(raw)) {
    const known = MAIN[key];
    if (!known) report.push({ path: key, status: UNSUPPORTED, note: "Unbekannte Option." });
    else if (known[0] !== OK) report.push({ path: key, status: known[0], note: known[1] });
  }

  // layout: Graphwerk has its own looks (style), so the apexcharts-card layouts only map loosely.
  if (raw.layout !== undefined) {
    if (raw.layout === "minimal") {
      cfg.style ??= "minimal";
      report.push({ path: "layout", status: ADAPTED, note: "Als style: minimal übernommen." });
    } else {
      report.push({ path: "layout", status: ADAPTED, note: "Wird ignoriert; das Aussehen stellst du in Graphwerk mit style ein (modern, minimal, energy)." });
    }
    delete cfg.layout;
  }

  if (raw.range_selector !== undefined) translateRangeSelector(raw.range_selector, cfg, report);

  // header.*: options that only exist in apexcharts-card 3.0
  if (isObj(raw.header)) {
    for (const key of Object.keys(raw.header)) {
      if (HEADER_IGNORED.includes(key)) report.push({ path: `header.${key}`, status: ADAPTED, note: "Wird ignoriert; der Kopf hat in Graphwerk ein festes Aussehen." });
      else if (HEADER_ACTIONS.includes(key)) report.push({ path: `header.${key}`, status: UNSUPPORTED, note: "Aktionen beim Tippen auf den Kopf kommen in einer späteren Version." });
    }
  }

  if (isObj(raw.all_series_config)) {
    const all = { ...raw.all_series_config };
    cfg.all_series_config = all;
    translateSeries(all, "all_series_config", span, report);
  }

  // chart_type
  if (raw.chart_type === "scatter") {
    report.push({ path: "chart_type", status: ADAPTED, note: "Wird als Linie gezeichnet; Streudiagramme kommen in einer späteren Version." });
    delete cfg.chart_type;
  } else if (raw.chart_type === "timeline") {
    report.push({ path: "chart_type", status: UNSUPPORTED, note: "Zustands-Zeitleisten kommen in einer späteren Version; die Reihen werden als Linien gezeichnet." });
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
      translateSeries(s, `series[${i}]`, span, report);
    });
  }

  if (isObj(raw.apex_config)) {
    translateApexConfig(raw.apex_config, cfg, report);
    delete cfg.apex_config;
  }
  return { config: cfg, report };
}
