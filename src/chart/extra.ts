/**
 * Chart types beyond lines over time: gauge, ranking, histogram, heatmap and xy (scatter).
 * Pure functions like build.ts. Gauge, heatmap and xy need extra ECharts parts that the card
 * loads on demand (see modules.ts).
 */
import type { GraphwerkConfig } from "../config";
import { groupPoints } from "../data/group";
import type { Point } from "../data/types";
import { escapeHtml, formatNumber, hexToRgba, resolvePalette, valueAt, type BuildContext, type SeriesInput } from "./build";

type Option = Record<string, unknown>;

interface Item {
  input: SeriesInput;
  color: string;
}

function items(config: GraphwerkConfig, inputs: SeriesInput[], ctx: BuildContext): Item[] {
  const palette = resolvePalette(config, ctx.theme);
  return inputs
    .map((input, i) => ({ input, color: input.cfg.color ?? palette[i % palette.length] }))
    .filter(({ input }) => input.cfg.show?.in_chart !== false);
}

/** Colour for a value when the series has colour thresholds. */
function thresholdColor(item: Item, value: number | null): string {
  let color = item.color;
  if (value !== null) for (const t of item.input.cfg.color_threshold ?? []) if (value >= t.value) color = t.color;
  return color;
}

function unitOf(input: SeriesInput): string {
  return input.unit ? ` ${input.unit}` : "";
}

function tooltipBase(ctx: BuildContext): Option {
  const { theme } = ctx;
  return { confine: true, backgroundColor: theme.background, borderColor: theme.divider, textStyle: { color: theme.text } };
}

/** Smallest "round" number (1, 2 or 5 times a power of ten) that is not below the value. */
export function niceCeil(value: number): number {
  if (!(value > 0)) return 1;
  const pow = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 5, 10].find((m) => m * pow >= value) ?? 10) * pow;
}

// ---------- Gauge: current value on a ring ----------

export function buildGaugeOption(config: GraphwerkConfig, inputs: SeriesInput[], ctx: BuildContext): Option {
  const { theme, locale } = ctx;
  const list = items(config, inputs, ctx);
  const single = list.length === 1;
  const showLegend = !single && (config.legend?.show ?? true);
  const width = single ? 14 : Math.max(5, Math.min(12, 44 / list.length));
  const values = new Map<string, string>();
  const series = list.map((item, i) => {
    const s = item.input.cfg;
    const value = valueAt(item.input.points, ctx.now);
    const min = typeof s.min === "number" ? s.min : 0;
    // Percent values run to 100; everything else to the next round number above the value.
    const max = typeof s.max === "number" ? s.max : item.input.unit === "%" ? 100 : niceCeil(Math.abs(value ?? 0));
    const text = value === null ? "–" : `${formatNumber(value, s.float_precision, locale)}${unitOf(item.input)}`;
    values.set(item.input.name, text);
    return {
      type: "gauge",
      name: item.input.name,
      min,
      max,
      // One series: an open arc like a speedometer. Several: closed rings inside each other.
      startAngle: single ? 210 : 90,
      endAngle: single ? -30 : -270,
      center: [showLegend ? "32%" : "50%", single ? "58%" : "50%"],
      radius: `${(single ? 92 : 86) - i * (width * 1.9)}%`,
      pointer: { show: false },
      progress: { show: true, width, roundCap: true, itemStyle: { color: thresholdColor(item, value) } },
      axisLine: { roundCap: true, lineStyle: { width, color: [[1, hexToRgba(item.color, 0.14)]] } },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      title: { show: false },
      detail: single
        ? { show: true, valueAnimation: false, offsetCenter: [0, 0], fontSize: 28, fontWeight: 500, color: theme.text, formatter: () => text }
        : { show: false },
      data: [{ value: value ?? min, name: item.input.name }],
      animationDurationUpdate: 300,
    };
  });
  return {
    textStyle: { fontFamily: theme.fontFamily ?? "sans-serif" },
    tooltip: { ...tooltipBase(ctx), trigger: "item", formatter: (p: { seriesName: string }) => `${escapeHtml(p.seriesName)}: <b>${escapeHtml(values.get(p.seriesName) ?? "")}</b>` },
    legend: {
      show: showLegend,
      orient: "vertical",
      left: "62%",
      top: "middle",
      icon: "circle",
      itemWidth: 8,
      itemHeight: 8,
      textStyle: { color: theme.secondaryText },
      data: list.map((item) => ({ name: item.input.name, itemStyle: { color: item.color } })),
      formatter: (name: string) => `${name}  ${values.get(name) ?? ""}`,
      selectedMode: false,
    },
    series,
  };
}

// ---------- Ranking: current values as sorted bars ----------

export function buildRankingOption(config: GraphwerkConfig, inputs: SeriesInput[], ctx: BuildContext): Option {
  const { theme, locale } = ctx;
  const rows = items(config, inputs, ctx)
    .map((item) => ({ item, value: valueAt(item.input.points, ctx.now) }))
    .sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity));
  const text = (r: (typeof rows)[number]) =>
    r.value === null ? "–" : `${formatNumber(r.value, r.item.input.cfg.float_precision, locale)}${unitOf(r.item.input)}`;
  return {
    textStyle: { fontFamily: theme.fontFamily ?? "sans-serif" },
    animationDurationUpdate: 300,
    grid: { left: 4, right: 56, top: 6, bottom: 4, containLabel: true },
    tooltip: { ...tooltipBase(ctx), trigger: "item", formatter: (p: { dataIndex: number }) => `${escapeHtml(rows[p.dataIndex].item.input.name)}: <b>${escapeHtml(text(rows[p.dataIndex]))}</b>` },
    xAxis: { type: "value", show: false },
    yAxis: {
      type: "category",
      inverse: true,
      data: rows.map((r) => r.item.input.name),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: theme.text },
    },
    series: [
      {
        type: "bar",
        barMaxWidth: 18,
        data: rows.map((r) => ({ value: r.value ?? 0, itemStyle: { color: thresholdColor(r.item, r.value), borderRadius: 4 } })),
        label: { show: true, position: "right", color: theme.secondaryText, formatter: (p: { dataIndex: number }) => text(rows[p.dataIndex]) },
      },
    ],
  };
}

// ---------- Histogram: how long a value stayed in which range ----------

const BINS = 16;

/** Share of time (in percent) that a series spent in each of `bins` equal ranges between min and max. */
export function timeShare(points: Point[], start: number, end: number, min: number, max: number, bins = BINS): number[] {
  const out = new Array<number>(bins).fill(0);
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const [t, v] = points[i];
    const until = Math.min(i + 1 < points.length ? points[i + 1][0] : end, end);
    const from = Math.max(t, start);
    if (v === null || until <= from) continue;
    const bin = max > min ? Math.min(bins - 1, Math.max(0, Math.floor(((v - min) / (max - min)) * bins))) : 0;
    out[bin] += until - from;
    total += until - from;
  }
  return total ? out.map((d) => (d / total) * 100) : out;
}

export function buildHistogramOption(config: GraphwerkConfig, inputs: SeriesInput[], ctx: BuildContext): Option {
  const { theme, locale } = ctx;
  const list = items(config, inputs, ctx);
  const end = Math.min(ctx.now, ctx.end);
  let min = Infinity;
  let max = -Infinity;
  for (const { input } of list)
    for (const [t, v] of input.points)
      if (v !== null && t >= ctx.start && t <= end) {
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
  if (!Number.isFinite(min)) [min, max] = [0, 1];
  // Round bin edges, so the axis reads 18, 18.5, 19 instead of 18.03, 18.47, …
  const step = niceCeil((max - min || 1) / BINS);
  min = Math.floor(min / step) * step;
  const bins = Math.max(1, Math.min(40, Math.ceil((max - min) / step + 1e-9) || 1));
  max = min + bins * step;
  const decimals = step >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(step)));
  const edge = (i: number) => formatNumber(min + i * step, decimals, locale);
  const showLegend = config.legend?.show ?? list.length > 1;
  return {
    textStyle: { fontFamily: theme.fontFamily ?? "sans-serif" },
    animationDurationUpdate: 0,
    grid: { left: 4, right: 8, top: 12, bottom: showLegend ? 32 : 4, containLabel: true },
    legend: { show: showLegend, bottom: 0, icon: "roundRect", itemWidth: 12, itemHeight: 4, textStyle: { color: theme.secondaryText } },
    tooltip: {
      ...tooltipBase(ctx),
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params: Array<{ seriesName: string; value: number; color: string; dataIndex: number }>) => {
        if (!params.length) return "";
        const i = params[0].dataIndex;
        const unit = list[0] ? unitOf(list[0].input) : "";
        const head = `<div style="opacity:.7;margin-bottom:4px">${edge(i)} – ${edge(i + 1)}${escapeHtml(unit)}</div>`;
        return head + params.map((p) => `<div><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${escapeHtml(p.color)};margin-right:6px"></span>${escapeHtml(p.seriesName)}: <b>${formatNumber(p.value, 1, locale)} %</b></div>`).join("");
      },
    },
    xAxis: {
      type: "category",
      data: Array.from({ length: bins }, (_, i) => edge(i)),
      axisLine: { lineStyle: { color: theme.divider } },
      axisTick: { show: false },
      axisLabel: { color: theme.secondaryText, hideOverlap: true },
    },
    yAxis: {
      type: "value",
      axisLabel: { color: theme.secondaryText, formatter: (v: number) => `${formatNumber(v, 0, locale)} %` },
      splitLine: { lineStyle: { color: theme.divider, type: "dashed", opacity: 0.6 } },
    },
    series: list.map((item) => ({
      type: "bar",
      name: item.input.name,
      color: item.color,
      barMaxWidth: 28,
      itemStyle: { borderRadius: [3, 3, 0, 0], opacity: item.input.cfg.opacity ?? 1 },
      data: timeShare(item.input.points, ctx.start, end, min, max, bins),
    })),
  };
}

// ---------- Heatmap: hour of day by day ----------

export function buildHeatmapOption(config: GraphwerkConfig, inputs: SeriesInput[], ctx: BuildContext): Option {
  const { theme, locale } = ctx;
  const item = items(config, inputs, ctx)[0];
  if (!item) return { series: [] };
  const dayFormat = new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "numeric" });
  const days: string[] = [];
  const dayIndex = new Map<string, number>();
  const cursor = new Date(ctx.start);
  cursor.setHours(0, 0, 0, 0);
  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  // Iterate by calendar day so days with a clock change still get exactly one column.
  while (cursor.getTime() < ctx.end && days.length < 400) {
    dayIndex.set(key(cursor), days.length);
    days.push(dayFormat.format(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  // The card loads this series as one value per hour.
  const cells = new Map<string, number>();
  let min = Infinity;
  let max = -Infinity;
  for (const [t, v] of item.input.points) {
    if (v === null || t < ctx.start || t >= ctx.end) continue;
    const d = new Date(t);
    const x = dayIndex.get(key(d));
    if (x === undefined) continue;
    cells.set(`${x}|${d.getHours()}`, v);
    min = Math.min(min, v);
    max = Math.max(max, v);
  }
  if (!Number.isFinite(min)) [min, max] = [0, 1];
  const data = [...cells].map(([k, v]) => [...k.split("|").map(Number), v]);
  const thresholds = item.input.cfg.color_threshold;
  const visualMap = thresholds?.length
    ? {
        type: "piecewise",
        show: false,
        dimension: 2,
        pieces: [{ lt: thresholds[0].value, color: item.color }, ...thresholds.map((t, k) => ({ gte: t.value, ...(k + 1 < thresholds.length ? { lt: thresholds[k + 1].value } : {}), color: t.color }))],
      }
    : { type: "continuous", show: false, dimension: 2, min, max: max > min ? max : min + 1, inRange: { color: [hexToRgba(item.color, 0.08), item.color] } };
  const hours = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}:00`);
  return {
    textStyle: { fontFamily: theme.fontFamily ?? "sans-serif" },
    animation: false,
    grid: { left: 4, right: 8, top: 6, bottom: 4, containLabel: true },
    tooltip: {
      ...tooltipBase(ctx),
      trigger: "item",
      formatter: (p: { value: [number, number, number] }) =>
        `<div style="opacity:.7;margin-bottom:4px">${days[p.value[0]]}, ${hours[p.value[1]]}</div>${escapeHtml(item.input.name)}: <b>${formatNumber(p.value[2], item.input.cfg.float_precision, locale)}${escapeHtml(unitOf(item.input))}</b>`,
    },
    visualMap,
    xAxis: { type: "category", data: days, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: theme.secondaryText, hideOverlap: true }, splitArea: { show: false } },
    yAxis: { type: "category", data: hours, inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: theme.secondaryText, interval: 5 } },
    series: [{ type: "heatmap", name: item.input.name, data, itemStyle: { borderColor: theme.background, borderWidth: 0.5, borderRadius: 1 }, emphasis: { itemStyle: { borderColor: theme.text, borderWidth: 1 } } }],
  };
}

// ---------- XY: one sensor against another ----------

/** Pairs two series by time: both are averaged into the same small time steps. */
export function pairSeries(x: Point[], y: Point[], start: number, end: number, steps = 240): Array<[number, number]> {
  const size = Math.max(60_000, Math.round((end - start) / steps / 60_000) * 60_000);
  const cfg = { func: "avg" as const, duration: `${size}ms`, fill: "last" as const };
  const ys = new Map(groupPoints(y, start, end, cfg).map(([t, v]) => [t, v]));
  const out: Array<[number, number]> = [];
  for (const [t, xv] of groupPoints(x, start, end, cfg)) {
    const yv = ys.get(t);
    if (xv !== null && yv !== null && yv !== undefined) out.push([xv, yv]);
  }
  return out;
}

export function buildXyOption(config: GraphwerkConfig, inputs: SeriesInput[], ctx: BuildContext): Option {
  const { theme, locale } = ctx;
  const list = items(config, inputs, ctx);
  const [xItem, ...yItems] = list;
  if (!xItem || !yItems.length) return { series: [] };
  const end = Math.min(ctx.now, ctx.end);
  const showLegend = config.legend?.show ?? yItems.length > 1;
  const axis = (name: string, input: SeriesInput): Option => ({
    type: "value",
    scale: true,
    name,
    nameLocation: "middle",
    nameTextStyle: { color: theme.secondaryText },
    axisLine: { lineStyle: { color: theme.divider } },
    axisLabel: { color: theme.secondaryText, showMinLabel: false, showMaxLabel: false, formatter: (v: number) => formatNumber(v, input.cfg.float_precision, locale) },
    splitLine: { lineStyle: { color: theme.divider, type: "dashed", opacity: 0.6 } },
  });
  const pairs = yItems.map((item) => pairSeries(xItem.input.points, item.input.points, ctx.start, end));
  const extras = config.xy_histograms || config.xy_density ? xyExtras(config, pairs, xItem.color, yItems[0].color) : undefined;
  const bottom = showLegend ? 52 : 26;
  return {
    textStyle: { fontFamily: theme.fontFamily ?? "sans-serif" },
    animation: false,
    // With histograms all three areas need the same fixed edges, so their bars line up with the dots.
    grid: [extras?.margins ? { left: 54, right: "17%", top: "20%", bottom: bottom + 24 } : { left: 30, right: 10, top: 12, bottom, containLabel: true }, ...(extras?.grids(bottom + 24) ?? [])],
    legend: { show: showLegend, bottom: 0, icon: "circle", itemWidth: 8, itemHeight: 8, textStyle: { color: theme.secondaryText } },
    tooltip: {
      ...tooltipBase(ctx),
      trigger: "item",
      formatter: (p: { seriesIndex: number; value: [number, number] }) => {
        const yItem = yItems[p.seriesIndex];
        return `${escapeHtml(xItem.input.name)}: <b>${formatNumber(p.value[0], xItem.input.cfg.float_precision, locale)}${escapeHtml(unitOf(xItem.input))}</b><br>${escapeHtml(yItem.input.name)}: <b>${formatNumber(p.value[1], yItem.input.cfg.float_precision, locale)}${escapeHtml(unitOf(yItem.input))}</b>`;
      },
    },
    xAxis: [{ ...axis(`${xItem.input.name}${xItem.input.unit ? ` (${xItem.input.unit})` : ""}`, xItem.input), nameGap: 26, ...(extras ? { min: extras.x[0], max: extras.x[1] } : {}) }, ...(extras?.xAxes ?? [])],
    yAxis: [
      { ...axis(yItems.length === 1 ? `${yItems[0].input.name}${yItems[0].input.unit ? ` (${yItems[0].input.unit})` : ""}` : "", yItems[0].input), nameGap: 38, ...(extras ? { min: extras.y[0], max: extras.y[1] } : {}) },
      ...(extras?.yAxes ?? []),
    ],
    series: [
      ...yItems.map((item, i) => ({
        type: "scatter",
        name: item.input.name,
        color: item.color,
        symbolSize: extras?.density ? 4 : 6,
        itemStyle: { opacity: item.input.cfg.opacity ?? 0.55 },
        data: pairs[i],
        ...(i === 0 && extras?.density ? { markArea: extras.density } : {}),
      })),
      ...(extras?.series ?? []),
    ],
  };
}

/** Counts how many values fall into each of `bins` equal ranges between min and max. */
export function countBins(values: number[], min: number, max: number, bins: number): number[] {
  const out = new Array<number>(bins).fill(0);
  for (const v of values) out[max > min ? Math.min(bins - 1, Math.max(0, Math.floor(((v - min) / (max - min)) * bins))) : 0]++;
  return out;
}

/** Histograms at the edges and the density behind the dots of an xy chart. */
function xyExtras(config: GraphwerkConfig, pairs: Array<Array<[number, number]>>, xColor: string, yColor: string) {
  const all = pairs.flat();
  const range = (values: number[]): [number, number] => {
    if (!values.length) return [0, 1];
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const pad = (hi - lo || Math.abs(hi) || 1) * 0.05;
    return [lo - pad, hi + pad];
  };
  const x = range(all.map((p) => p[0]));
  const y = range(all.map((p) => p[1]));
  const margins = !!config.xy_histograms;
  const hidden = { show: false };
  const BARS = 24;
  const bar = (color: string) => ({ type: "bar", silent: true, barCategoryGap: "12%", itemStyle: { color: hexToRgba(color, 0.7), borderRadius: 1 }, tooltip: { show: false } });
  const CELLS = 14;
  let density: Option | undefined;
  if (config.xy_density && pairs[0]?.length) {
    const counts = new Array<number>(CELLS * CELLS).fill(0);
    const cell = (v: number, [lo, hi]: [number, number]) => Math.min(CELLS - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * CELLS)));
    for (const [px, py] of pairs[0]) counts[cell(py, y) * CELLS + cell(px, x)]++;
    const most = Math.max(...counts);
    const w = (x[1] - x[0]) / CELLS;
    const h = (y[1] - y[0]) / CELLS;
    density = {
      silent: true,
      animation: false,
      label: { show: false },
      data: counts.flatMap((count, i) => {
        if (!count) return [];
        const cx = x[0] + (i % CELLS) * w;
        const cy = y[0] + Math.floor(i / CELLS) * h;
        // Square root, so that rarely visited areas stay visible next to the hot spot.
        return [[{ coord: [cx, cy], itemStyle: { color: hexToRgba(yColor, 0.06 + 0.5 * Math.sqrt(count / most)) } }, { coord: [cx + w, cy + h] }]];
      }),
    };
  }
  return {
    x,
    y,
    margins,
    density,
    grids: (bottom: number): Option[] =>
      margins
        ? [
            { left: 54, right: "17%", top: 6, height: "13%" },
            { right: 6, width: "13%", top: "20%", bottom },
          ]
        : [],
    xAxes: margins ? [{ type: "category", gridIndex: 1, ...hidden }, { type: "value", gridIndex: 2, ...hidden }] : [],
    yAxes: margins ? [{ type: "value", gridIndex: 1, ...hidden }, { type: "category", gridIndex: 2, ...hidden }] : [],
    series: margins
      ? [
          { ...bar(xColor), xAxisIndex: 1, yAxisIndex: 1, data: countBins(all.map((p) => p[0]), x[0], x[1], BARS) },
          { ...bar(yColor), xAxisIndex: 2, yAxisIndex: 2, data: countBins(all.map((p) => p[1]), y[0], y[1], BARS) },
        ]
      : [],
  };
}

// ---------- Flow: where the power comes from and where it goes (Sankey) ----------

/**
 * Splits the series into sources (left) and consumers (right).
 * flow "in" / "out" is fixed; without it the sign decides: positive values feed in,
 * negative values draw out (e.g. a battery or grid sensor that changes sign).
 */
export function flowSides(list: Array<{ name: string; value: number | null; flow?: "in" | "out" }>): { ins: Array<[string, number]>; outs: Array<[string, number]> } {
  const ins: Array<[string, number]> = [];
  const outs: Array<[string, number]> = [];
  for (const { name, value, flow } of list) {
    if (value === null || value === 0) continue;
    const side = flow ?? (value > 0 ? "in" : "out");
    // A fixed role only counts in its own direction: an exporting "in" sensor is not a source.
    if (flow && value < 0) continue;
    (side === "in" ? ins : outs).push([name, Math.abs(value)]);
  }
  return { ins, outs };
}

/**
 * Flow as circles: sources on the left, consumers on the right, the total in the middle.
 * Dots travel along the lines in the direction of the flow; more power means a thicker line and faster dots.
 */
function buildFlowCirclesOption(config: GraphwerkConfig, inputs: SeriesInput[], ctx: BuildContext): Option {
  const { theme, locale } = ctx;
  const list = items(config, inputs, ctx);
  const threshold = Math.max(0, config.flow_threshold ?? 0);
  const nodes = list.map((item) => {
    const value = valueAt(item.input.points, ctx.now);
    const side = item.input.cfg.flow ?? (value !== null && value < 0 ? "out" : "in");
    // A fixed role only counts in its own direction, like in the band style.
    const raw = value === null || (item.input.cfg.flow && value < 0) ? 0 : Math.abs(value);
    // Standby noise (a few watts from an inverter at night) is not a flow.
    const amount = raw > threshold ? raw : 0;
    return { item, side, amount, extras: item.input.extras ?? [] };
  });
  const text = (input: SeriesInput | undefined, value: number) => `${formatNumber(value, input?.cfg.float_precision, locale)}${input ? unitOf(input) : ""}`;
  const sum = (side: string) => nodes.filter((n) => n.side === side).reduce((a, n) => a + n.amount, 0);
  const total = Math.max(sum("in"), sum("out"));
  const place = (side: "in" | "out") => {
    const group = nodes.filter((n) => n.side === side);
    const step = Math.min(34, 84 / Math.max(1, group.length));
    return group.map((n, k) => ({ ...n, x: side === "in" ? 13 : 87, y: 50 + (k - (group.length - 1) / 2) * step }));
  };
  const placed = [...place("in"), ...place("out")];
  // Circles shrink when many of them share one side of a low card.
  const most = Math.max(1, nodes.filter((n) => n.side === "in").length, nodes.filter((n) => n.side === "out").length);
  // Extra values need room: every extra line makes the circles a little larger, as far as the height allows.
  const lines = Math.max(0, ...nodes.map((n) => n.extras.length));
  const room = ((ctx.height ?? 260) * Math.min(34, 84 / most)) / 100 - 8;
  const size = Math.round(Math.min(62 + 13 * lines, Math.max(38, room)));
  const small = size < 54 + 10 * lines;
  const motion = ctx.motion !== false && config.flow_animation !== false;
  const label = (name: string, value: string, extras: string[] = []) => ({
    show: true,
    position: "inside",
    formatter: () => [`{v|${value}}`, ...extras.map((e) => `{e|${e}}`), `{n|${name}}`].join("\n"),
    rich: {
      v: { fontSize: small ? 10 : 12, fontWeight: 600, color: theme.text, lineHeight: small ? 12 : 15 },
      e: { fontSize: small ? 9 : 10, color: theme.text, lineHeight: small ? 11 : 13 },
      n: { fontSize: small ? 9 : 10, color: theme.secondaryText, lineHeight: small ? 10 : 12 },
    },
  });
  const hidden = { type: "value", min: 0, max: 100, show: false };
  return {
    textStyle: { fontFamily: theme.fontFamily ?? "sans-serif" },
    animation: false,
    grid: { left: 0, right: 0, top: 0, bottom: 0 },
    xAxis: hidden,
    yAxis: { ...hidden, inverse: true },
    tooltip: { show: false },
    series: [
      ...placed.map((n) => {
        const share = total ? n.amount / total : 0;
        const active = n.amount > 0;
        return {
          type: "lines",
          coordinateSystem: "cartesian2d",
          silent: true,
          z: 1,
          zlevel: 1, // own canvas layer: the moving dots do not redraw the rest
          lineStyle: { color: n.item.color, width: active ? 1.5 + 3.5 * share : 1, opacity: active ? 0.4 : 0.15, curveness: (n.side === "in" ? -1 : 1) * ((n.y - 50) / 220) },
          effect: { show: motion && active, period: 4.5 - 2.5 * share, symbolSize: 5 + 3 * share, color: n.item.color, trailLength: 0.25 },
          data: [{ coords: n.side === "in" ? [[n.x, n.y], [50, 50]] : [[50, 50], [n.x, n.y]] }],
        };
      }),
      {
        type: "scatter",
        z: 3,
        zlevel: 2,
        silent: true,
        symbol: "circle",
        data: [
          ...placed.map((n) => ({
            value: [n.x, n.y],
            symbolSize: size,
            itemStyle: { color: theme.background, borderColor: n.item.color, borderWidth: 2.5, opacity: 1, borderType: n.amount > 0 ? "solid" : [3, 3] },
            label: label(n.item.input.name, n.amount > 0 ? text(n.item.input, n.amount) : "–", n.extras),
          })),
          {
            value: [50, 50],
            symbolSize: Math.round(size * 1.25),
            itemStyle: { color: theme.background, borderColor: theme.secondaryText, borderWidth: 3, opacity: 1 },
            label: label(config.flow_hub ?? "", text(list[0]?.input, total)),
          },
        ],
      },
    ],
  };
}

export function buildFlowOption(config: GraphwerkConfig, inputs: SeriesInput[], ctx: BuildContext): Option {
  if (config.flow_style === "circles") return buildFlowCirclesOption(config, inputs, ctx);
  const { theme, locale } = ctx;
  const list = items(config, inputs, ctx);
  const byName = new Map(list.map((item) => [item.input.name, item]));
  const threshold = Math.max(0, config.flow_threshold ?? 0);
  const quiet = (v: number | null) => (v !== null && Math.abs(v) <= threshold ? 0 : v);
  const { ins, outs } = flowSides(list.map((item) => ({ name: item.input.name, value: quiet(valueAt(item.input.points, ctx.now)), flow: item.input.cfg.flow })));
  const hub = config.flow_hub ?? "";
  const totalIn = ins.reduce((a, [, v]) => a + v, 0);
  const totalOut = outs.reduce((a, [, v]) => a + v, 0);
  // Whatever the listed consumers do not account for is shown as "rest", so both sides add up.
  const rest = totalIn - totalOut;
  const restName = config.flow_rest ?? "…";
  // The same on the other side: consumers that no listed source covers.
  const total = Math.max(totalIn, totalOut);
  if (rest > total * 0.02) outs.push([restName, rest]);
  else if (-rest > total * 0.02) ins.push([restName, -rest]);
  const hubId = "\u0000hub";
  const text = (name: string, value: number) => {
    const input = byName.get(name)?.input ?? list[0]?.input;
    return `${formatNumber(value, input?.cfg.float_precision, locale)}${input ? unitOf(input) : ""}`;
  };
  const node = (name: string, value: number, depth: number, align: "left" | "right") => ({
    name,
    depth,
    value,
    itemStyle: { color: byName.get(name)?.color ?? theme.secondaryText, borderRadius: 4 },
    label: { position: align === "left" ? "right" : "left", formatter: () => `{n|${name}}  {v|${text(name, value)}}` },
  });
  const empty = !ins.length || !outs.length;
  return {
    textStyle: { fontFamily: theme.fontFamily ?? "sans-serif" },
    animationDurationUpdate: 300,
    tooltip: {
      ...tooltipBase(ctx),
      trigger: "item",
      formatter: (p: { dataType: string; name: string; value: number; data: { source?: string; target?: string } }) => {
        const name = p.dataType === "edge" ? (p.data.source === hubId ? p.data.target : p.data.source) : p.name;
        return !name || name === hubId ? "" : `${escapeHtml(name)}: <b>${escapeHtml(text(name, p.value))}</b>`;
      },
    },
    series: empty
      ? []
      : [
          {
            type: "sankey",
            left: 4,
            right: 4,
            top: 10,
            bottom: 10,
            nodeWidth: 10,
            nodeGap: 20,
            nodeAlign: "justify",
            draggable: false,
            layoutIterations: 0,
            emphasis: { focus: "adjacency" },
            label: { color: theme.text, rich: { n: { color: theme.secondaryText, fontSize: 11, lineHeight: 14 }, v: { color: theme.text, fontSize: 12, fontWeight: 500, lineHeight: 14 } } },
            // Links fade from the colour of the source into the colour of the target.
            lineStyle: { color: "gradient", opacity: 0.32, curveness: 0.5 },
            data: [
              ...ins.map(([name, value]) => node(name, value, 0, "left")),
              { name: hubId, depth: 1, itemStyle: { color: theme.divider, borderRadius: 4 }, label: { show: !!hub, position: "top", formatter: () => hub, color: theme.secondaryText } },
              ...outs.map(([name, value]) => node(name, value, 2, "right")),
            ],
            links: [...ins.map(([name, value]) => ({ source: name, target: hubId, value })), ...outs.map(([name, value]) => ({ source: hubId, target: name, value }))],
          },
        ],
    ...(empty ? { title: { text: "–", left: "center", top: "middle", textStyle: { color: theme.secondaryText, fontWeight: 400 } } } : {}),
  };
}
