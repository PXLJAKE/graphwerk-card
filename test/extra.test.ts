import { describe, expect, it } from "vitest";
import { buildOption, DEFAULT_PALETTE, escapeHtml, type BuildContext, type SeriesInput } from "../src/chart/build";
import { buildFlowOption, countBins, flowSides, niceCeil, pairSeries, timeShare } from "../src/chart/extra";
import { normalizeConfig, type GraphwerkConfig } from "../src/config";
import { translateApex } from "../src/apex/translate";
import type { Point } from "../src/data/types";

const H = 3_600_000;
const ctx: BuildContext = {
  start: 0,
  end: 24 * H,
  now: 12 * H,
  locale: "de-DE",
  theme: { text: "#000", secondaryText: "#666", divider: "#ddd", background: "#fff", palette: DEFAULT_PALETTE },
};

function build(chart: string, series: Array<Record<string, unknown> & { points: Point[] }>, extra: Record<string, unknown> = {}) {
  const config = normalizeConfig({ type: "x", chart_type: chart, ...extra, series: series.map((s, i) => ({ entity: `sensor.s${i}`, ...s, points: undefined })) });
  const inputs: SeriesInput[] = config.series.map((cfg, i) => ({ cfg, name: cfg.name ?? cfg.entity ?? "", unit: (series[i].unit as string) ?? "kW", points: series[i].points }));
  return buildOption(config, inputs, ctx) as Record<string, unknown> & { series: Array<Record<string, unknown>> };
}

describe("helpers", () => {
  it("niceCeil rounds up to 1, 2 or 5 times a power of ten", () => {
    expect([0.7, 3.2, 17, 100, 0, -4].map(niceCeil)).toEqual([1, 5, 20, 100, 1, 1]);
  });

  it("timeShare weighs values by how long they lasted", () => {
    // 6 h at 10, 18 h at 20; the first hour before the window does not count.
    const share = timeShare([[-H, 10], [6 * H, 20]], 0, 24 * H, 10, 20, 2);
    expect(share).toEqual([25, 75]);
    expect(timeShare([], 0, H, 0, 1, 2)).toEqual([0, 0]);
  });

  it("pairSeries matches two sensors by time", () => {
    const pairs = pairSeries([[0, 1], [12 * H, 3]], [[0, 10], [12 * H, 30]], 0, 24 * H, 2);
    expect(pairs).toEqual([[1, 10], [3, 30]]);
  });

  it("flowSides splits by sign or by fixed role", () => {
    const { ins, outs } = flowSides([
      { name: "Sun", value: 2 },
      { name: "Battery", value: -1.5 },
      { name: "House", value: 1, flow: "out" },
      { name: "Grid", value: -0.2, flow: "in" },
      { name: "Idle", value: 0 },
      { name: "Gone", value: null },
    ]);
    expect(ins).toEqual([["Sun", 2]]);
    expect(outs).toEqual([["Battery", 1.5], ["House", 1]]);
  });
});

describe("chart types", () => {
  it("gauge: one ring per series, percent runs to 100", () => {
    const o = build("gauge", [{ name: "Battery", unit: "%", points: [[H, 78]] }, { name: "PV", max: 10, points: [[H, 2]] }]);
    expect(o.series).toHaveLength(2);
    expect(o.series.every((s) => s.type === "gauge")).toBe(true);
    expect(o.series[0].max).toBe(100);
    expect(o.series[1].max).toBe(10);
  });

  it("ranking: sorted bars of the current values", () => {
    const o = build("ranking", [{ name: "A", points: [[H, 1]] }, { name: "B", points: [[H, 5]] }]);
    expect(o.series[0].type).toBe("bar");
    expect(JSON.stringify(o.yAxis)).toMatch(/"A".*"B"|"B".*"A"/);
  });

  it("histogram: bars in percent of time", () => {
    const o = build("histogram", [{ name: "T", unit: "°C", points: [[0, 20], [6 * H, 22]] }]);
    const data = o.series[0].data as Array<number | { value: number }>;
    const sum = data.reduce<number>((a, d) => a + (typeof d === "number" ? d : d.value), 0);
    expect(o.series[0].type).toBe("bar");
    expect(Math.round(sum)).toBe(100);
  });

  it("heatmap: cells with a colour scale", () => {
    const o = build("heatmap", [{ name: "PV", points: [[H, 1], [2 * H, 3]] }]);
    expect(o.series[0].type).toBe("heatmap");
    expect(o.visualMap).toBeTruthy();
  });

  it("xy: first series on the x axis", () => {
    const o = build("xy", [{ name: "Outside", unit: "°C", points: [[0, 1], [12 * H, 3]] }, { name: "Heating", points: [[0, 6], [12 * H, 4]] }]);
    expect(o.series).toHaveLength(1);
    expect(o.series[0].type).toBe("scatter");
  });

  it("flow: sources, hub, consumers and the remainder", () => {
    const o = build("flow", [{ name: "Sun", points: [[H, 3]] }, { name: "House", flow: "out", points: [[H, 1]] }], { flow_rest: "Other" });
    const s = o.series[0] as { type: string; data: Array<{ name: string; value: number }>; links: unknown[] };
    expect(s.type).toBe("sankey");
    expect(s.data.map((n) => n.name)).toEqual(expect.arrayContaining(["Sun", "House", "Other"]));
    expect(s.data.find((n) => n.name === "Other")?.value).toBe(2);
    expect(s.links).toHaveLength(3);
  });

  it("flow without any power draws nothing instead of failing", () => {
    expect(build("flow", [{ name: "Sun", points: [[H, 0]] }]).series).toEqual([]);
  });
});

describe("0.6.0 views", () => {
  it("countBins counts values per range", () => {
    expect(countBins([0, 1, 2, 9, 10], 0, 10, 2)).toEqual([3, 2]);
  });

  it("flow circles: one line per series, idle ones without moving dots, total in the middle", () => {
    const o = build("flow", [{ name: "Sun", points: [[H, 3]] }, { name: "Grid", flow: "in", points: [[H, 0]] }, { name: "House", flow: "out", points: [[H, 2]] }], { flow_style: "circles" });
    const lines = o.series.filter((s) => s.type === "lines") as Array<{ effect: { show: boolean } }>;
    expect(lines.map((l) => l.effect.show)).toEqual([true, false, true]);
    const nodes = o.series.find((s) => s.type === "scatter") as { data: Array<{ label: { formatter: () => string } }> };
    expect(nodes.data).toHaveLength(4);
    expect(nodes.data[3].label.formatter()).toContain("3");
  });

  it("flow circles respect reduced motion", () => {
    const config = normalizeConfig({ type: "x", chart_type: "flow", flow_style: "circles", series: [{ entity: "sensor.a" }] });
    const o = buildOption(config, [{ cfg: config.series[0], name: "A", unit: "W", points: [[H, 5]] }], { ...ctx, motion: false }) as { series: Array<{ type: string; effect?: { show: boolean } }> };
    expect(o.series[0].effect?.show).toBe(false);
  });

  it("xy with histograms and density adds two bar series and coloured cells", () => {
    const o = build("xy", [{ name: "Outside", points: [[0, 1], [12 * H, 3]] }, { name: "Heating", points: [[0, 6], [12 * H, 4]] }], { xy_histograms: true, xy_density: true });
    expect(o.series.map((s) => s.type)).toEqual(["scatter", "bar", "bar"]);
    expect((o.series[0].markArea as { data: unknown[] }).data.length).toBeGreaterThan(0);
    expect(o.grid).toHaveLength(3);
  });

  it("band: invisible base plus the difference on top", () => {
    const config = normalizeConfig({ type: "x", series: [{ entity: "sensor.a", band: true }] });
    const o = buildOption(config, [{ cfg: config.series[0], name: "A", unit: "°C", points: [[0, 5], [H, 6]], band: { min: [[0, 4], [H, 5]], max: [[0, 7], [H, 6.5]] } }], ctx) as { series: Array<{ data: Point[]; stack?: string }> };
    expect(o.series).toHaveLength(3);
    expect(o.series[1].data).toEqual([[0, 4], [H, 5]]);
    expect(o.series[2].data).toEqual([[0, 3], [H, 1.5]]);
    expect(o.series[1].stack).toBe(o.series[2].stack);
  });

  it("panels: one grid and time axis per panel, zoom covers all", () => {
    const config = normalizeConfig({ type: "x", zoom: true, now: { show: true }, series: [{ entity: "sensor.a" }, { entity: "sensor.b", panel: 2, type: "column" }] });
    const inputs: SeriesInput[] = config.series.map((cfg, i) => ({ cfg, name: `S${i}`, unit: "", points: [[H, 1], [2 * H, 2]] }));
    const o = buildOption(config, inputs, { ...ctx, height: 300 }) as { grid: unknown[]; xAxis: unknown[]; yAxis: Array<{ gridIndex: number; scale: boolean }>; series: Array<Record<string, unknown>>; dataZoom: Array<{ xAxisIndex: number[] }> };
    expect(o.grid).toHaveLength(2);
    expect(o.xAxis).toHaveLength(2);
    expect(o.yAxis.map((y) => [y.gridIndex, y.scale])).toEqual([[0, true], [1, false]]);
    expect(o.series.slice(0, 2).map((s) => s.xAxisIndex)).toEqual([0, 1]);
    // The "now" line is drawn in both panels.
    expect(o.series.filter((s) => s.markLine)).toHaveLength(2);
    expect(o.dataZoom[0].xAxisIndex).toEqual([0, 1]);
    expect(o.series.some((s) => "__panel" in s)).toBe(false);
  });

  it("a single panel leaves the option as it was", () => {
    const o = build("line", [{ name: "A", points: [[H, 1]] }]);
    expect(Array.isArray(o.grid)).toBe(false);
    expect(o.series.some((s) => "__panel" in s || "__marks" in s)).toBe(false);
  });
});

describe("apexcharts-card", () => {
  it("radialBar becomes gauge", () => {
    const { config, report } = translateApex({ type: "custom:apexcharts-card", chart_type: "radialBar", series: [{ entity: "sensor.a", max: 50 }] });
    expect(config.chart_type).toBe("gauge");
    expect(report.find((r) => r.path === "chart_type")?.status).toBe("adapted");
  });
});

describe("flow as circles", () => {
  const theme = { text: "#000", secondaryText: "#666", divider: "#ccc", background: "#fff", palette: ["#111", "#222"] };
  const ctx = { start: 0, end: 1000, now: 500, theme, locale: "en" } as unknown as BuildContext;
  const input = (name: string, value: number, extras?: string[]): SeriesInput => ({ cfg: { entity: name, flow: "in" }, name, unit: "W", points: [[100, value]], extras });
  const config = { type: "x", graph_span: "1h", chart_type: "flow", flow_style: "circles", flow_threshold: 10, series: [] } as unknown as GraphwerkConfig;
  const option = buildFlowOption(config, [input("Solar", 8, ["today 4 kWh"]), input("Grid", 500)], ctx) as { series: Array<{ type: string; effect?: { show: boolean }; data: Array<{ label?: { formatter: () => string } }> }> };

  it("does not animate values up to the threshold", () => {
    const lines = option.series.filter((s) => s.type === "lines");
    expect(lines.map((s) => s.effect?.show)).toEqual([false, true]);
  });

  it("shows extra values below the live value", () => {
    const nodes = option.series.find((s) => s.type === "scatter")!.data;
    expect(nodes[0].label!.formatter()).toBe("{v|–}\n{e|today 4 kWh}\n{n|Solar}");
  });
});

describe("tooltips escape names, units and colours", () => {
  const EVIL = '<img src=x onerror="alert(1)">';
  const pts: Point[] = [[H, 1], [2 * H, 2], [11 * H, 3]];
  type Tip = { tooltip: { formatter: (p: unknown) => string } };
  const safe = (html: string) => {
    expect(html).toContain("&lt;img");
    expect(html).not.toContain("<img");
    expect(html).not.toContain('"alert');
  };

  it("escapeHtml replaces every character that can leave text or an attribute", () => {
    expect(escapeHtml(`<a href="x" title='y'>&\``)).toBe("&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&#96;");
    expect(escapeHtml(undefined)).toBe("");
  });

  it("line and mirror", () => {
    for (const chart of ["line", "mirror"]) {
      const o = build(chart, [{ name: EVIL, unit: EVIL, points: pts }]) as unknown as Tip;
      safe(o.tooltip.formatter([{ seriesName: EVIL, value: [H, 1], color: '"><img src=x onerror="alert(1)">', axisValue: H }]));
    }
  });

  it("pie and donut", () => {
    for (const chart of ["pie", "donut"]) {
      const o = build(chart, [{ name: EVIL, unit: EVIL, points: pts }]) as unknown as Tip;
      safe(o.tooltip.formatter({ name: EVIL, value: 3, percent: 100 }));
    }
  });

  it("gauge, ranking, histogram, heatmap, xy and flow", () => {
    const two = [{ name: EVIL, unit: EVIL, points: pts }, { name: EVIL + "2", unit: EVIL, points: pts }];
    safe((build("gauge", two) as unknown as Tip).tooltip.formatter({ seriesName: EVIL }));
    safe((build("ranking", two) as unknown as Tip).tooltip.formatter({ dataIndex: 0 }));
    safe((build("histogram", two) as unknown as Tip).tooltip.formatter([{ seriesName: EVIL, value: 50, color: '"><img src=x onerror="alert(1)">', dataIndex: 0 }]));
    safe((build("heatmap", two) as unknown as Tip).tooltip.formatter({ value: [0, 1, 2] }));
    safe((build("xy", two) as unknown as Tip).tooltip.formatter({ seriesIndex: 0, value: [1, 2] }));
    safe((build("flow", [{ name: EVIL, unit: EVIL, flow: "in", points: pts }, { name: "Haus", unit: EVIL, flow: "out", points: pts }]) as unknown as Tip).tooltip.formatter({ dataType: "node", name: EVIL, value: 3, data: {} }));
  });
});
