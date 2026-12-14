/**
 * Turns the card config plus loaded data into an ECharts option.
 * Pure function without DOM or Home Assistant access, so it is easy to test.
 */
import type { GraphwerkConfig, SeriesConfig, YAxisConfig } from "../config";
import type { Point } from "../data/types";
import { buildFlowOption, buildGaugeOption, buildHeatmapOption, buildHistogramOption, buildRankingOption, buildXyOption } from "./extra";
import { PALETTES, stylePreset, STYLES } from "./styles";

export interface Theme {
  text: string;
  secondaryText: string;
  divider: string;
  background: string;
  palette: string[];
  /** Resolved font of the card. Canvas text cannot use "inherit". */
  fontFamily?: string;
}

export interface SeriesInput {
  cfg: SeriesConfig;
  name: string;
  unit: string;
  points: Point[];
  /** Same series from an earlier period, already shifted into the current window. */
  compare?: Point[];
  /** Lowest and highest value per time step, drawn as a pale band around the line. */
  band?: { min: Point[]; max: Point[] };
  /** Flow circles: ready-made texts of the extra values (flow_extra), resolved by the card. */
  extras?: string[];
}

export interface BuildContext {
  start: number;
  end: number;
  now: number;
  theme: Theme;
  locale: string;
  /** Visible time range while the user has zoomed in. */
  zoom?: [number, number];
  /** Height of the chart area in pixels (needed to place several panels). */
  height?: number;
  /** False when the user prefers reduced motion: no moving dots. */
  motion?: boolean;
}

// Calm, modern colours that work on light and dark themes.
export const DEFAULT_PALETTE = STYLES.modern.palette;

type Option = Record<string, unknown>;

function axisLimit(value: number | string | undefined, kind: "min" | "max"): unknown {
  if (value === undefined || value === "auto") return undefined;
  if (typeof value === "number") return value;
  const soft = /^~\s*(-?\d+(?:\.\d+)?)$/.exec(value);
  if (soft) {
    const limit = Number(soft[1]);
    // Soft limit: show at least up to this value, more when the data needs it.
    return kind === "min" ? (v: { min: number }) => Math.min(v.min, limit) : (v: { max: number }) => Math.max(v.max, limit);
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

const HTML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" };

/**
 * Makes text safe to put into a tooltip. ECharts assigns the formatter result to innerHTML, and names,
 * units and colours come from entities and the card config, so they may contain markup.
 */
export function escapeHtml(text: unknown): string {
  return String(text ?? "").replace(/[&<>"'`]/g, (c) => HTML_ESCAPES[c]);
}

export function formatNumber(value: number, decimals: number | undefined, locale: string): string {
  const d = decimals ?? (Math.abs(value) >= 100 ? 0 : Math.abs(value) >= 10 ? 1 : 2);
  // Round first and add 0 so that e.g. -0.3 with 0 decimals shows "0", not "-0".
  const rounded = Number(value.toFixed(Math.min(Math.max(d, 0), 20))) + 0;
  return rounded.toLocaleString(locale, { maximumFractionDigits: d, minimumFractionDigits: 0 });
}

/** Value that is valid at `time`: the newest point not after it (for prices and forecasts). */
export function valueAt(points: Point[], time: number): number | null {
  let value: number | null = null;
  for (const [t, v] of points) {
    if (t > time) break;
    value = v;
  }
  return value;
}

/** Repeats the last value up to `until` so a line does not stop at the last state change. */
export function extendPoints(points: Point[], until: number): Point[] {
  const last = points[points.length - 1];
  if (!last || last[1] === null || last[0] >= until) return points;
  return [...points, [until, last[1]]];
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[sorted.length >> 1];
}

/**
 * Home Assistant only stores a value when it changes. After a quiet phase a sudden jump
 * (window opened, device switched on) would be drawn as a long slope that never happened.
 * This keeps the old value until shortly before such a jump. Evenly spaced data is left alone.
 */
export function holdBeforeJumps(points: Point[]): Point[] {
  if (points.length < 4) return points;
  const gaps: number[] = [];
  const steps: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1][1];
    const b = points[i][1];
    gaps.push(points[i][0] - points[i - 1][0]);
    if (a !== null && b !== null && a !== b) steps.push(Math.abs(b - a));
  }
  const gap = median(gaps);
  const step = median(steps);
  if (gap <= 0 || step <= 0) return points;
  const out: Point[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [t0, v0] = points[i - 1];
    const [t1, v1] = points[i];
    if (v0 !== null && v1 !== null && t1 - t0 > 2 * gap && Math.abs(v1 - v0) > 4 * step) out.push([t1 - Math.min(gap, 60_000), v0]);
    out.push(points[i]);
  }
  return out;
}

export function hexToRgba(color: string, alpha: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) return color;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** Colours for series without their own: colour list, then palette, then the style or theme. */
export function resolvePalette(config: GraphwerkConfig, theme: Theme): string[] {
  if (config.color_list?.length) return config.color_list;
  return PALETTES[config.palette ?? ""] ?? (config.style ? stylePreset(config.style).palette : theme.palette);
}

/** Which side a series is drawn on in a mirror chart: first series on top, the others below. */
export function mirrorSide(s: SeriesConfig, index: number): "top" | "bottom" {
  return s.side ?? (index === 0 ? "top" : "bottom");
}

function buildPieOption(config: GraphwerkConfig, inputs: SeriesInput[], ctx: BuildContext): Option {
  const { theme, locale } = ctx;
  const preset = stylePreset(config.style);
  const palette = config.color_list?.length ? config.color_list : (PALETTES[config.palette ?? ""] ?? preset.palette);
  const data = inputs
    .map((input, i) => ({ input, i }))
    .filter(({ input }) => input.cfg.show?.in_chart !== false)
    .map(({ input, i }) => {
      const value = valueAt(input.points, ctx.now);
      return {
        name: input.name,
        // Pies cannot show negative parts; they count as zero.
        value: value === null ? 0 : Math.max(0, value),
        itemStyle: { color: input.cfg.color ?? palette[i % palette.length] },
      };
    });
  const units = new Map(inputs.map((i) => [i.name, i]));
  const donut = config.chart_type === "donut";
  const showLegend = config.legend?.show ?? true;
  return {
    animationDurationUpdate: 0,
    textStyle: { fontFamily: theme.fontFamily ?? "sans-serif" },
    tooltip: {
      trigger: "item",
      confine: true,
      backgroundColor: theme.background,
      borderColor: theme.divider,
      textStyle: { color: theme.text },
      formatter: (p: { name: string; value: number; percent: number }) => {
        const input = units.get(p.name);
        const unit = input?.unit ? " " + escapeHtml(input.unit) : "";
        return `${escapeHtml(p.name)}: <b>${formatNumber(p.value, input?.cfg.float_precision, locale)}${unit}</b> (${formatNumber(p.percent, 0, locale)} %)`;
      },
    },
    legend: {
      show: showLegend,
      orient: "vertical",
      left: "62%",
      top: "middle",
      icon: "circle",
      itemWidth: 8,
      itemHeight: 8,
      textStyle: { color: theme.secondaryText },
    },
    series: [
      {
        type: "pie",
        radius: donut ? ["52%", "80%"] : [0, "80%"],
        center: [showLegend ? "32%" : "50%", "50%"],
        avoidLabelOverlap: true,
        itemStyle: { borderRadius: donut ? preset.barRadius + 3 : 0, borderColor: theme.background, borderWidth: 2 },
        label: { show: false },
        emphasis: { scale: true, scaleSize: 4 },
        data,
      },
    ],
  };
}

export function buildOption(config: GraphwerkConfig, inputs: SeriesInput[], ctx: BuildContext): Option {
  switch (config.chart_type) {
    case "pie":
    case "donut":
      return buildPieOption(config, inputs, ctx);
    case "gauge":
      return buildGaugeOption(config, inputs, ctx);
    case "ranking":
      return buildRankingOption(config, inputs, ctx);
    case "histogram":
      return buildHistogramOption(config, inputs, ctx);
    case "heatmap":
      return buildHeatmapOption(config, inputs, ctx);
    case "xy":
      return buildXyOption(config, inputs, ctx);
    case "flow":
      return buildFlowOption(config, inputs, ctx);
  }
  const { theme, locale } = ctx;
  const preset = stylePreset(config.style);
  const mirror = config.chart_type === "mirror";
  const yaxes: YAxisConfig[] = config.yaxis?.length ? config.yaxis : [{}];
  const axisIndex = (id: string | undefined) => {
    const i = id ? yaxes.findIndex((y) => y.id === id) : 0;
    return i < 0 ? 0 : i;
  };

  const palette = config.color_list?.length ? config.color_list : (PALETTES[config.palette ?? ""] ?? (config.style ? preset.palette : theme.palette));
  const visualMaps: Option[] = [];
  const legendSelected: Record<string, boolean> = {};
  const legendData: string[] = [];
  const series: Option[] = [];

  inputs.forEach((input, index) => {
    const s = input.cfg;
    if (s.show?.in_chart === false) return;
    const color = s.color ?? palette[index % palette.length];
    const type = s.type ?? "line";
    const extendTo = s.extend_to === undefined ? "end" : s.extend_to;
    let data = input.points;
    // Mirror chart: series below the zero line are drawn negative, labels still show positive values.
    if (mirror && mirrorSide(s, index) === "bottom") data = data.map(([t, v]) => [t, v === null ? null : -Math.abs(v)]);
    else if (mirror) data = data.map(([t, v]) => [t, v === null ? null : Math.abs(v)]);
    if (type !== "column" && s.curve !== "stepline") data = holdBeforeJumps(data);
    if (type !== "column" && extendTo) data = extendPoints(data, extendTo === "now" ? Math.min(ctx.now, ctx.end) : ctx.end);

    if (s.color_threshold?.length) {
      // Step colours by value: below the first threshold the series colour, then each threshold's colour.
      const t = s.color_threshold;
      const pieces: Option[] = [{ lt: t[0].value, color }];
      t.forEach((th, k) => pieces.push({ gte: th.value, ...(k + 1 < t.length ? { lt: t[k + 1].value } : {}), color: th.color }));
      visualMaps.push({ type: "piecewise", show: false, dimension: 1, seriesIndex: series.length, pieces });
    }
    if (s.show?.in_legend !== false) legendData.push(input.name);
    if (s.show?.hidden_by_default) legendSelected[input.name] = false;

    const dash = s.line_style === "dotted" ? [2, 4] : s.line_style === "dashed" ? [6, 5] : s.stroke_dash ? [s.stroke_dash, s.stroke_dash] : "solid";
    const fmt = (v: number) => formatNumber(mirror ? Math.abs(v) : v, s.float_precision, locale);
    const common: Option = {
      name: input.name,
      data,
      color,
      __panel: s.panel ?? 1,
      yAxisIndex: axisIndex(s.yaxis_id),
      ...(config.stacked ? { stack: `stack-${axisIndex(s.yaxis_id)}` } : {}),
    };
    // Highest and lowest value as a dot with its number.
    const ext = s.show?.extremas;
    if (ext) {
      const kinds = typeof ext === "string" ? (["min", "max"] as const).filter((k) => ext.includes(k)) : (["max", "min"] as const);
      common.markPoint = {
        symbol: "circle",
        symbolSize: 7,
        animation: false,
        itemStyle: { color, borderColor: theme.background, borderWidth: 1.5 },
        label: {
          show: true,
          color: theme.text,
          fontSize: 11,
          textBorderColor: theme.background,
          textBorderWidth: 2,
          formatter: (p: { value: number }) => fmt(p.value),
        },
        data: kinds.map((k) => ({ type: k, label: { position: k === "max" ? "top" : "bottom" } })),
      };
    }
    if (s.show?.average) {
      common.markLine = {
        silent: true,
        symbol: "none",
        animation: false,
        lineStyle: { color, type: [2, 3], width: 1, opacity: 0.8 },
        label: { show: true, position: "insideEndTop", color: theme.secondaryText, fontSize: 11, formatter: (p: { value: number }) => `⌀ ${fmt(p.value)}` },
        data: [{ type: "average" }],
      };
    }

    if (type === "column") {
      series.push({
        ...common,
        type: "bar",
        barMaxWidth: 24,
        itemStyle: {
          // Rounded on the outer end; bars below the zero line in a mirror chart point down.
          borderRadius: mirror && mirrorSide(s, index) === "bottom" ? [0, 0, preset.barRadius, preset.barRadius] : [preset.barRadius, preset.barRadius, 0, 0],
          opacity: s.opacity ?? 1,
        },
      });
      return;
    }
    const opacity = s.opacity ?? (type === "area" ? preset.areaOpacity : 1);
    series.push({
      ...common,
      type: "line",
      showSymbol: false,
      symbol: "circle",
      symbolSize: 6,
      smooth: s.curve === "smooth" || (s.curve === undefined && preset.smoothDefault) ? 0.4 : false,
      // Monotone smoothing never swings above or below the real values, so jumps get no extra spike.
      smoothMonotone: "x",
      step: s.curve === "stepline" ? "end" : false,
      sampling: "lttb",
      connectNulls: false,
      lineStyle: { width: s.stroke_width ?? preset.lineWidth, type: dash },
      ...(type === "area"
        ? {
            areaStyle: {
              color: {
                type: "linear",
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: hexToRgba(color, opacity) },
                  { offset: 1, color: hexToRgba(color, 0.02) },
                ],
              },
            },
          }
        : {}),
    });
    // The same series from an earlier period: pale and dashed behind the current one.
    if (input.compare?.length) {
      series.push({
        name: `${input.name} ⟲`,
        type: "line",
        data: input.compare,
        color,
        yAxisIndex: axisIndex(s.yaxis_id),
        __panel: s.panel ?? 1,
        showSymbol: false,
        smooth: s.curve === "smooth" ? 0.4 : false,
        smoothMonotone: "x",
        step: s.curve === "stepline" ? "end" : false,
        sampling: "lttb",
        silent: true,
        z: 1,
        lineStyle: { width: 1.5, type: [4, 4], opacity: 0.45 },
        tooltip: { show: false },
      });
    }
    // Band between the lowest and highest value of each time step: an invisible base line
    // plus the difference stacked on top of it, filled with the series colour.
    if (input.band?.min.length && input.band.max.length) {
      const top = new Map(input.band.max.map(([t, v]) => [t, v]));
      const part = {
        type: "line",
        yAxisIndex: axisIndex(s.yaxis_id),
        __panel: s.panel ?? 1,
        stack: `band-${index}`,
        stackStrategy: "all",
        showSymbol: false,
        silent: true,
        z: 1,
        lineStyle: { opacity: 0 },
        tooltip: { show: false },
        smooth: s.curve === "smooth" ? 0.4 : false,
        smoothMonotone: "x",
      };
      series.push({ ...part, name: `${input.name} ▁`, data: input.band.min });
      series.push({
        ...part,
        name: `${input.name} ▔`,
        color,
        areaStyle: { color: hexToRgba(color, 0.18) },
        data: input.band.min.map(([t, low]) => {
          const high = top.get(t);
          return [t, low === null || high === null || high === undefined ? null : high - low];
        }),
      });
    }
  });

  // Vertical "now" marker and horizontal limit lines live on an own, invisible series per axis,
  // so they do not collide with the average line of a data series.
  const marks = new Map<number, Option[]>();
  const addMark = (axis: number, mark: Option) => marks.set(axis, [...(marks.get(axis) ?? []), mark]);
  // "Now" is useful as soon as the window reaches into the future (prices, forecasts).
  if (config.now?.show && series.length && ctx.now > ctx.start && ctx.now < ctx.end) {
    addMark(0, {
      xAxis: ctx.now,
      lineStyle: { color: config.now.color ?? theme.secondaryText, type: "dashed", width: 1 },
      label: { show: !!config.now.label, formatter: config.now.label ?? "", color: theme.secondaryText, position: "end" },
    });
  }
  for (const line of series.length ? (config.lines ?? []) : []) {
    const color = line.color ?? theme.secondaryText;
    addMark(axisIndex(line.yaxis_id), {
      yAxis: line.value,
      lineStyle: { color, type: [6, 4], width: 1.2 },
      label: { show: !!line.label, formatter: line.label ?? "", color, position: "insideEndTop", fontSize: 11, textBorderColor: theme.background, textBorderWidth: 3 },
    });
  }
  marks.forEach((data, axis) => {
    // One invisible point per limit keeps the line inside the visible value range.
    const anchors = data.filter((m) => typeof m.yAxis === "number").map((m) => [ctx.start, m.yAxis]);
    series.push({
      type: "line",
      data: anchors,
      yAxisIndex: axis,
      __marks: true,
      silent: true,
      showSymbol: false,
      lineStyle: { opacity: 0 },
      tooltip: { show: false },
      markLine: { silent: true, symbol: "none", animation: false, data },
    });
  });

  // Room above and below the line so the numbers at the highest and lowest point are not cut off.
  const hasExtremas = inputs.some((i) => i.cfg.show?.extremas && i.cfg.show?.in_chart !== false);
  const units = new Map(inputs.map((i) => [i.name, i]));
  const timeFormat = new Intl.DateTimeFormat(locale, { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

  return splitPanels({
    animation: true,
    animationDuration: 300,
    animationDurationUpdate: 0,
    textStyle: { fontFamily: theme.fontFamily ?? "sans-serif" },
    grid: { left: 4, right: 8, top: hasExtremas ? 22 : 12, bottom: (config.legend?.show ?? legendData.length > 1) ? 32 : 4, containLabel: true },
    ...(visualMaps.length ? { visualMap: visualMaps } : {}),
    ...(config.zoom
      ? {
          dataZoom: [
            {
              type: "inside",
              xAxisIndex: 0,
              filterMode: "none",
              // Plain scrolling must keep moving the dashboard, so the wheel only zooms with Ctrl.
              zoomOnMouseWheel: "ctrl",
              moveOnMouseMove: true,
              moveOnMouseWheel: false,
              preventDefaultMouseMove: false,
              ...(ctx.zoom ? { startValue: ctx.zoom[0], endValue: ctx.zoom[1] } : {}),
            },
          ],
        }
      : {}),
    legend: {
      show: config.legend?.show ?? legendData.length > 1,
      data: legendData,
      selected: legendSelected,
      bottom: 0,
      icon: "roundRect",
      itemWidth: 12,
      itemHeight: 4,
      textStyle: { color: theme.secondaryText },
    },
    tooltip: {
      trigger: "axis",
      confine: true,
      backgroundColor: theme.background,
      borderColor: theme.divider,
      textStyle: { color: theme.text },
      axisPointer: { type: "line", lineStyle: { color: theme.divider } },
      formatter: (params: Array<{ seriesName: string; value: Point; color: string; axisValue: number }>) => {
        if (!params.length) return "";
        const head = `<div style="opacity:.7;margin-bottom:4px">${timeFormat.format(params[0].axisValue)}</div>`;
        const rows = params
          .filter((p) => units.has(p.seriesName) && p.value?.[1] !== null && p.value?.[1] !== undefined)
          .map((p) => {
            const input = units.get(p.seriesName);
            const raw = p.value[1] as number;
            const value = formatNumber(mirror ? Math.abs(raw) : raw, input?.cfg.float_precision, locale);
            return `<div><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${escapeHtml(p.color)};margin-right:6px"></span>${escapeHtml(p.seriesName)}: <b>${value}${input?.unit ? " " + escapeHtml(input.unit) : ""}</b></div>`;
          });
        return head + rows.join("");
      },
    },
    xAxis: {
      type: "time",
      min: ctx.start,
      max: ctx.end,
      axisLine: { lineStyle: { color: theme.divider } },
      axisTick: { show: false },
      axisLabel: {
        color: theme.secondaryText,
        hideOverlap: true,
        formatter: { year: "{yyyy}", month: "{d}.{M}.", day: "{d}.{M}.", hour: "{HH}:{mm}", minute: "{HH}:{mm}", second: "{HH}:{mm}:{ss}" },
      },
      splitLine: { show: false },
    },
    yAxis: yaxes.map((y, yi) => ({
      type: "value",
      show: y.show !== false,
      position: y.opposite ? "right" : "left",
      min: axisLimit(y.min, "min"),
      max: axisLimit(y.max, "max"),
      // Columns must start at zero, otherwise their heights mislead; lines may zoom to their range.
      scale: !inputs.some((i) => i.cfg.type === "column" && axisIndex(i.cfg.yaxis_id) === yi),
      ...(hasExtremas ? { boundaryGap: ["12%", "8%"] } : {}),
      axisLabel: {
        color: theme.secondaryText,
        formatter: (v: number) => formatNumber(mirror ? Math.abs(v) : v, y.decimals, locale),
      },
      splitLine: { show: preset.gridLines, lineStyle: { color: theme.divider, type: "dashed", opacity: 0.6 } },
    })),
    series,
  }, ctx);
}

/**
 * Series with `panel: 2`, `panel: 3`, … get their own chart area below the first one.
 * All panels share the time axis: zoom, the pointer and the tooltip move together.
 */
function splitPanels(option: Option, ctx: BuildContext): Option {
  const series = option.series as Option[];
  const panels = [...new Set(series.filter((s) => !s.__marks).map((s) => s.__panel as number))].sort((a, b) => a - b);
  if (panels.length < 2) {
    for (const s of series) {
      delete s.__panel;
      delete s.__marks;
    }
    return option;
  }

  const base = option.grid as { top: number; bottom: number };
  const height = ctx.height && ctx.height > 0 ? ctx.height : 300;
  const gap = 22;
  const labels = 20; // time labels below the last panel
  const each = Math.max(40, (height - base.top - base.bottom - labels - gap * (panels.length - 1)) / panels.length);
  const yAxes = option.yAxis as Option[];
  const hasRight = yAxes.some((y) => y.position === "right" && y.show !== false);
  const grid = panels.map((_, p) => ({ left: 44, right: hasRight ? 44 : 10, top: base.top + p * (each + gap), height: each }));
  const xAxis = panels.map((_, p) => {
    const x = option.xAxis as Option;
    return { ...x, gridIndex: p, axisLabel: { ...(x.axisLabel as Option), show: p === panels.length - 1 } };
  });

  const yAxis: Option[] = [];
  const axisOf = new Map<string, number>();
  const axisFor = (panel: number, original: number): number => {
    const key = `${panel}|${original}`;
    if (!axisOf.has(key)) {
      axisOf.set(key, yAxis.length);
      yAxis.push({ ...yAxes[original], gridIndex: panel, splitNumber: each < 110 ? 2 : 4 });
    }
    return axisOf.get(key)!;
  };
  const out: Option[] = [];
  for (const s of series) {
    const { __panel, __marks, ...rest } = s;
    const original = (rest.yAxisIndex as number) ?? 0;
    if (!__marks) {
      const p = Math.max(0, panels.indexOf(__panel as number));
      out.push({ ...rest, xAxisIndex: p, yAxisIndex: axisFor(p, original), ...(rest.stack ? { stack: `${rest.stack as string}-p${p}` } : {}) });
      continue;
    }
    // The "now" line crosses every panel; limit lines stay in the first one.
    const mark = rest.markLine as { data: Option[] };
    panels.forEach((_, p) => {
      const data = mark.data.filter((m) => p === 0 || m.xAxis !== undefined);
      if (data.length) out.push({ ...rest, data: p === 0 ? rest.data : [], xAxisIndex: p, yAxisIndex: axisFor(p, p === 0 ? original : 0), markLine: { ...mark, data } });
    });
  }
  // Columns start at zero; that must not flatten the lines of the other panels.
  yAxis.forEach((axis, i) => {
    axis.scale = !out.some((s) => s.yAxisIndex === i && s.type === "bar");
  });
  const zoom = option.dataZoom as Option[] | undefined;
  return {
    ...option,
    grid,
    xAxis,
    yAxis,
    series: out,
    axisPointer: { link: [{ xAxisIndex: "all" }] },
    ...(zoom ? { dataZoom: zoom.map((z) => ({ ...z, xAxisIndex: panels.map((_, p) => p) })) } : {}),
  };
}
