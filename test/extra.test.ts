import { describe, expect, it } from "vitest";
import { buildOption, DEFAULT_PALETTE, type BuildContext, type SeriesInput } from "../src/chart/build";
import { flowSides, niceCeil, pairSeries, timeShare } from "../src/chart/extra";
import { normalizeConfig } from "../src/config";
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

describe("apexcharts-card", () => {
  it("radialBar becomes gauge", () => {
    const { config, report } = translateApex({ type: "custom:apexcharts-card", chart_type: "radialBar", series: [{ entity: "sensor.a", max: 50 }] });
    expect(config.chart_type).toBe("gauge");
    expect(report.find((r) => r.path === "chart_type")?.status).toBe("adapted");
  });
});
