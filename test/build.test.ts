import { describe, expect, it } from "vitest";
import { buildOption, DEFAULT_PALETTE, extendPoints, formatNumber, holdBeforeJumps, valueAt, type BuildContext, type SeriesInput } from "../src/chart/build";
import { normalizeConfig } from "../src/config";
import type { Point } from "../src/data/types";

const H = 3_600_000;
const ctx: BuildContext = {
  start: 0,
  end: 24 * H,
  now: 12 * H,
  locale: "de-DE",
  theme: { text: "#000", secondaryText: "#666", divider: "#ddd", background: "#fff", palette: DEFAULT_PALETTE },
};

function input(cfg: Record<string, unknown>, points: Point[] = [[H, 1], [2 * H, 2]]): SeriesInput {
  const c = normalizeConfig({ type: "x", series: [{ entity: "sensor.a", ...cfg }] }).series[0];
  return { cfg: c, name: c.name ?? c.entity, unit: "kW", points };
}

type Series = Record<string, unknown> & { data: Point[] };
const seriesOf = (o: Record<string, unknown>) => o.series as Series[];

describe("buildOption", () => {
  it("draws a line extended to the end of the window", () => {
    const o = buildOption(normalizeConfig({ type: "x", series: [{ entity: "sensor.a" }] }), [input({})], ctx);
    const s = seriesOf(o)[0];
    expect(s.type).toBe("line");
    expect(s.data[s.data.length - 1]).toEqual([24 * H, 2]);
    expect(s.sampling).toBe("lttb");
  });

  it("respects extend_to now and false", () => {
    const cfg = normalizeConfig({ type: "x", series: [{ entity: "a" }] });
    expect(seriesOf(buildOption(cfg, [input({ extend_to: "now" })], ctx))[0].data.at(-1)).toEqual([12 * H, 2]);
    expect(seriesOf(buildOption(cfg, [input({ extend_to: false })], ctx))[0].data.at(-1)).toEqual([2 * H, 2]);
  });

  it("maps column, area and stepline", () => {
    const cfg = normalizeConfig({ type: "x", series: [{ entity: "a" }] });
    expect(seriesOf(buildOption(cfg, [input({ type: "column" })], ctx))[0].type).toBe("bar");
    expect(seriesOf(buildOption(cfg, [input({ type: "area" })], ctx))[0].areaStyle).toBeDefined();
    expect(seriesOf(buildOption(cfg, [input({ curve: "stepline" })], ctx))[0].step).toBe("end");
    expect(seriesOf(buildOption(cfg, [input({ curve: "smooth" })], ctx))[0].smooth).toBeTruthy();
  });

  it("assigns series to the right y axis and stacks per axis", () => {
    const cfg = normalizeConfig({
      type: "x",
      stacked: true,
      yaxis: [{ id: "power" }, { id: "price", opposite: true, min: 0, max: "~40" }],
      series: [{ entity: "a" }],
    });
    const o = buildOption(cfg, [input({ yaxis_id: "price" }), input({ yaxis_id: "power" })], ctx);
    expect(seriesOf(o).map((s) => s.yAxisIndex)).toEqual([1, 0]);
    expect(seriesOf(o)[0].stack).toBe("stack-1");
    const y = o.yAxis as Array<Record<string, unknown>>;
    expect(y[1].position).toBe("right");
    expect(y[1].min).toBe(0);
    expect((y[1].max as (v: { max: number }) => number)({ max: 30 })).toBe(40);
    expect((y[1].max as (v: { max: number }) => number)({ max: 55 })).toBe(55);
  });

  it("starts column axes at zero but lets line axes scale", () => {
    const cfg = normalizeConfig({ type: "x", yaxis: [{ id: "a" }, { id: "b" }], series: [{ entity: "a" }] });
    const o = buildOption(cfg, [input({ type: "column", yaxis_id: "a" }), input({ yaxis_id: "b" })], ctx);
    expect((o.yAxis as Array<{ scale: boolean }>).map((y) => y.scale)).toEqual([false, true]);
  });

  it("adds the now line only inside the window", () => {
    const cfg = normalizeConfig({ type: "x", now: { show: true, label: "Jetzt" }, series: [{ entity: "a" }] });
    expect(seriesOf(buildOption(cfg, [input({})], ctx)).some((s) => s.markLine)).toBe(true);
    expect(seriesOf(buildOption(cfg, [input({})], { ...ctx, now: 30 * H })).some((s) => s.markLine)).toBe(false);
  });

  it("draws limit lines, extremas, average, line styles and the comparison", () => {
    const cfg = normalizeConfig({ type: "x", zoom: true, palette: "ocean", lines: [{ value: "30", label: "Limit", color: "ff0000" }, { value: "x" }], series: [{ entity: "a" }] });
    expect(cfg.lines).toEqual([{ value: 30, label: "Limit", color: "#ff0000" }]);
    const main = input({ name: "A", line_style: "dotted", show: { extremas: "min", average: true } });
    const o = buildOption(cfg, [{ ...main, compare: [[0, 1], [H, 2]] }], { ...ctx, zoom: [H, 2 * H] });
    const series = seriesOf(o) as unknown as Array<{ name?: string; color: string; lineStyle: { type: unknown }; markPoint: { data: Array<{ type: string }> }; markLine: { data: Array<{ yAxis?: number }> } }>;
    expect(series.map((s) => s.name)).toEqual(["A", "A ⟲", undefined]);
    expect(series[0].color).toBe("#0ea5e9");
    expect(series[0].lineStyle.type).toEqual([2, 4]);
    expect(series[0].markPoint.data.map((d: { type: string }) => d.type)).toEqual(["min"]);
    expect(series[0].markLine.data).toEqual([{ type: "average" }]);
    expect(series[2].markLine.data[0].yAxis).toBe(30);
    expect((o.dataZoom as Array<Record<string, unknown>>)[0]).toMatchObject({ startValue: H, endValue: 2 * H, zoomOnMouseWheel: "ctrl" });
  });

  it("hides series from chart and legend as configured", () => {
    const cfg = normalizeConfig({ type: "x", series: [{ entity: "a" }] });
    const o = buildOption(cfg, [input({ name: "A", show: { in_chart: false } }), input({ name: "B", show: { hidden_by_default: true } }), input({ name: "C", show: { in_legend: false } })], ctx);
    expect(seriesOf(o).map((s) => s.name)).toEqual(["B", "C"]);
    const legend = o.legend as { data: string[]; selected: Record<string, boolean> };
    expect(legend.data).toEqual(["B"]);
    expect(legend.selected.B).toBe(false);
  });

  it("applies all_series_config defaults", () => {
    const cfg = normalizeConfig({ type: "x", all_series_config: { type: "column", show: { in_legend: false } }, series: [{ entity: "a", show: { in_header: false } }] });
    expect(cfg.series[0].type).toBe("column");
    expect(cfg.series[0].show).toEqual({ in_legend: false, in_header: false });
  });
});

describe("extendPoints", () => {
  it("does not extend past future data or after a gap", () => {
    expect(extendPoints([[5, 1]], 3)).toEqual([[5, 1]]);
    expect(extendPoints([[1, null]], 3)).toEqual([[1, null]]);
  });
});

describe("valueAt", () => {
  it("returns the value valid at a time", () => {
    const pts: Point[] = [[0, 1], [10, 2], [20, 3]];
    expect(valueAt(pts, 15)).toBe(2);
    expect(valueAt(pts, -1)).toBeNull();
    expect(valueAt(pts, 99)).toBe(3);
  });
});

describe("chart types and styles", () => {
  it("draws a donut from the current values", () => {
    const cfg = normalizeConfig({ type: "x", chart_type: "donut", series: [{ entity: "a" }] });
    const o = buildOption(cfg, [input({ name: "PV" }, [[H, 3], [20 * H, 9]]), input({ name: "Netz" }, [[H, -2]])], ctx);
    const pie = (o.series as Array<{ type: string; radius: unknown; data: Array<{ name: string; value: number }> }>)[0];
    expect(pie.type).toBe("pie");
    expect(pie.radius).toEqual(["52%", "80%"]);
    expect(pie.data.map((d) => [d.name, d.value])).toEqual([["PV", 3], ["Netz", 0]]);
  });

  it("mirrors the second series below the zero line", () => {
    const cfg = normalizeConfig({ type: "x", chart_type: "mirror", series: [{ entity: "a" }] });
    const o = buildOption(cfg, [input({ type: "column" }, [[H, 2]]), input({ type: "column" }, [[H, 3]])], ctx);
    expect(seriesOf(o).map((s) => s.data[0][1])).toEqual([2, -3]);
    const y = (o.yAxis as Array<{ axisLabel: { formatter: (v: number) => string } }>)[0];
    expect(y.axisLabel.formatter(-3)).toBe("3");
  });

  it("respects side for mirror charts", () => {
    const cfg = normalizeConfig({ type: "x", chart_type: "mirror", series: [{ entity: "a" }] });
    const o = buildOption(cfg, [input({ side: "bottom" }, [[H, 2]]), input({ side: "top" }, [[H, -3]])], ctx);
    expect(seriesOf(o).map((s) => s.data[0][1])).toEqual([-2, 3]);
  });

  it("applies the energy style", () => {
    const cfg = normalizeConfig({ type: "x", style: "energy", series: [{ entity: "a" }] });
    const s = seriesOf(buildOption(cfg, [input({})], ctx))[0];
    expect(s.color).toBe("#fbbf24");
    expect(s.smooth).toBeTruthy();
  });

  it("minimal style hides the grid", () => {
    const cfg = normalizeConfig({ type: "x", style: "minimal", series: [{ entity: "a" }] });
    const y = (buildOption(cfg, [input({})], ctx).yAxis as Array<{ splitLine: { show: boolean } }>)[0];
    expect(y.splitLine.show).toBe(false);
  });
});

describe("formatNumber", () => {
  it("never shows a negative zero", () => {
    expect(formatNumber(-0.3, 0, "de")).toBe("0");
    expect(formatNumber(-0, 1, "de")).toBe("0");
    expect(formatNumber(-1.26, 1, "de")).toBe("-1,3");
  });
});

describe("holdBeforeJumps", () => {
  const MIN = 60_000;
  it("keeps the old value until shortly before a sudden jump after a quiet phase", () => {
    const points: Point[] = [
      [0, 21], [10 * MIN, 21.1], [20 * MIN, 21], [30 * MIN, 21.1],
      [200 * MIN, 12], [201 * MIN, 12.5], [202 * MIN, 13],
    ];
    const out = holdBeforeJumps(points);
    expect(out).toHaveLength(points.length + 1);
    expect(out[4]).toEqual([199 * MIN, 21.1]);
  });
  it("leaves evenly spaced data untouched", () => {
    const points: Point[] = [[0, 1], [MIN, 9], [2 * MIN, 1], [3 * MIN, 1.2], [4 * MIN, 1.1]];
    expect(holdBeforeJumps(points)).toEqual(points);
  });
});
