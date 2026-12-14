import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildOption, DEFAULT_PALETTE } from "../src/chart/build";
import { normalizeConfig } from "../src/config";
import { translateApex } from "../src/apex/translate";
import { clearSeriesCache, loadSeries } from "../src/data/series";
import type { HassLike } from "../src/data/types";
import { dailyEnergy, nordpool, pvDashboard, solcast, temperatures, tibberPrices } from "./fixtures/apex-configs";

const theme = { text: "#000", secondaryText: "#666", divider: "#ddd", background: "#fff", palette: DEFAULT_PALETTE };

function hass(states: HassLike["states"], ws: (msg: Record<string, unknown>) => unknown = () => ({})): HassLike {
  return { states, callWS: vi.fn(async (m) => ws(m)) as HassLike["callWS"] };
}

const statuses = (cfg: Record<string, unknown>) => Object.fromEntries(translateApex(cfg).report.map((r) => [r.path, r.status]));

beforeEach(() => clearSeriesCache());

describe("apexcharts-card configs", () => {
  it("Tibber prices: data_generator, apex_config height/legend/yaxis", async () => {
    const cfg = normalizeConfig(tibberPrices);
    expect(cfg.type).toBe("custom:graphwerk-card");
    expect(cfg.height).toBe(250);
    expect(cfg.legend?.show).toBe(false);
    expect(cfg.yaxis?.[0].min).toBe(0);
    const h = hass({
      "sensor.electricity_price": {
        state: "0.3",
        attributes: { today: [{ startsAt: "2026-12-06T00:00:00+01:00", total: 0.3 }, { startsAt: "2026-12-06T01:00:00+01:00", total: 0.28 }] },
      },
    });
    const points = await loadSeries(h, cfg.series[0], 0, 1);
    expect(points).toEqual([
      [Date.parse("2026-12-06T00:00:00+01:00"), 0.3],
      [Date.parse("2026-12-06T01:00:00+01:00"), 0.28],
    ]);
    expect(h.callWS).not.toHaveBeenCalled();
  });

  it("Nordpool: generator returning Date objects", async () => {
    const cfg = normalizeConfig(nordpool);
    const h = hass({ "sensor.nordpool_kwh_de": { state: "1", attributes: { raw_today: [{ start: "2026-12-06T00:00:00Z", value: 12.3 }] } } });
    expect(await loadSeries(h, cfg.series[0], 0, 1)).toEqual([[Date.parse("2026-12-06T00:00:00Z"), 12.3]]);
  });

  it("Solcast: forecast + actual series", async () => {
    const cfg = normalizeConfig(solcast);
    const h = hass({ "sensor.solcast_pv_forecast_forecast_today": { state: "", attributes: { detailedForecast: [{ period_start: "2026-12-06T10:00:00Z", pv_estimate: 2.5 }] } } });
    expect((await loadSeries(h, cfg.series[0], 0, 1))[0][1]).toBe(2.5);
    expect(cfg.series[1].group_by?.func).toBe("avg");
  });

  it("daily energy: explains ignored options", () => {
    const s = statuses(dailyEnergy);
    expect(s["update_delay"]).toBe("adapted");
    expect(s["apex_config.chart.height"]).toBe("ok");
    expect(s["apex_config.chart.toolbar"]).toBe("adapted");
    expect(s["apex_config.dataLabels"]).toBe("adapted");
    expect(s["series[0].show.datalabels"]).toBe("unsupported");
    expect(normalizeConfig(dailyEnergy).height).toBe(250);
  });

  it("temperatures: color_threshold, transform, unsupported time_delta", async () => {
    const cfg = normalizeConfig(temperatures);
    expect(cfg.series[0].color_threshold?.map((t) => t.value)).toEqual([18, 22]);
    const s = statuses(temperatures);
    expect(s["experimental.color_threshold"]).toBe("ok");
    expect(s["series[0].show.extremas"]).toBeUndefined(); // supported since 0.3.0
    expect(s["series[1].time_delta"]).toBe("unsupported");

    const option = buildOption(cfg, cfg.series.map((c) => ({ cfg: c, name: c.entity, unit: "", points: [[0, 20]] })), { start: 0, end: 10, now: 5, theme, locale: "de" });
    const vm = option.visualMap as Array<{ seriesIndex: number; pieces: Array<Record<string, unknown>> }>;
    expect(vm[0].seriesIndex).toBe(0);
    expect(vm[0].pieces).toEqual([{ lt: 18, color: DEFAULT_PALETTE[0] }, { gte: 18, lt: 22, color: "blue" }, { gte: 22, color: "red" }]);

    const h = hass({}, () => ({ "binary_sensor.window": [{ s: "on", lu: 1 }, { s: "off", lu: 2 }] }));
    expect(await loadSeries(h, cfg.series[1], 0, 10_000)).toEqual([
      [1000, 1],
      [2000, 0],
    ]);
  });

  it("real-world patterns: colours without #, unit spaces, stacked, dashArray", () => {
    const cfg = normalizeConfig(pvDashboard);
    expect(cfg.stacked).toBe(true);
    expect(cfg.now?.color).toBe("#9E9E9E");
    expect(cfg.series[0].color).toBe("#FDB813");
    expect(cfg.series[0].color_threshold?.[0].color).toBe("#4DD0E1");
    expect(cfg.series[0].unit).toBe("W");
    expect(cfg.series[0].stroke_dash).toBeUndefined();
    expect(cfg.series[1].stroke_dash).toBe(6);
    expect(cfg.series[1].type).toBe("line");
  });

  it("flags unknown options instead of failing", () => {
    const s = statuses({ type: "custom:apexcharts-card", foo: 1, series: [{ entity: "a", bar: 2 }] });
    expect(s.foo).toBe("unsupported");
    expect(s["series[0].bar"]).toBe("unsupported");
  });

  it("does not modify the original config object", () => {
    const original = JSON.parse(JSON.stringify(tibberPrices));
    normalizeConfig(tibberPrices);
    expect(tibberPrices).toEqual(original);
  });
});

describe("apexcharts-card 3.0 configs", () => {
  const base = { type: "custom:apexcharts-card", graph_span: "7d" };

  it("turns range_selector presets into range buttons", () => {
    const { config, report } = translateApex({
      ...base,
      range_selector: { navigation: true, compare: true, presets: ["last_24h", "this_week", { name: "last_30d", label: "Month" }, "calendar", "constructor"] },
      series: [{ entity: "sensor.a" }],
    });
    expect(config.range_buttons).toEqual(["24h", "7d", "30d"]);
    expect(config.range_selector).toBeUndefined();
    const note = report.find((r) => r.path === "range_selector")!;
    expect(note.status).toBe("adapted");
    expect(note.note).toContain("calendar, constructor");
    expect(translateApex({ ...base, range_selector: { presets: ["calendar"] }, series: [{ entity: "a" }] }).config.range_buttons).toBe(true);
    expect(translateApex({ ...base, range_buttons: ["1h"], range_selector: { presets: ["last_24h"] }, series: [{ entity: "a" }] }).config.range_buttons).toEqual(["1h"]);
  });

  it("maps compare to one earlier period", () => {
    const compare = (value: unknown) => (translateApex({ ...base, series: [{ entity: "a", compare: value }] }).config.series as Array<{ compare?: string }>)[0].compare;
    expect(compare(true)).toBe("7d");
    expect(compare(2)).toBe("7d");
    expect(compare("-1y")).toBe("1y");
    expect(compare([-1, "-1y"])).toBeUndefined();
    expect(compare(["-1y", 1])).toBe("1y");
    expect(compare("1d")).toBe("1d");
    expect(compare(false)).toBeUndefined();
    // A Graphwerk value is taken over without a note.
    expect(statuses({ ...base, series: [{ entity: "a", compare: "1d" }] })["series[0].compare"]).toBeUndefined();
  });

  it("drops JavaScript in options but keeps transform and data_generator", () => {
    const { config, report } = translateApex({
      ...base,
      yaxis: [{ min: "[[[ return 0; ]]]", max: 10 }],
      now: { show: true, label: "EVAL:() => 'x'" },
      series: [{ entity: "a", transform: "return x * 2;", data_generator: "return [[[1, 2]]];", name: "[[[ return 'n'; ]]]" }],
    });
    expect(config.yaxis).toEqual([{ max: 10 }]);
    expect(config.now).toEqual({ show: true });
    const s = (config.series as Array<Record<string, unknown>>)[0];
    expect(s.transform).toBe("return x * 2;");
    expect(s.data_generator).toBe("return [[[1, 2]]];");
    expect(s.name).toBeUndefined();
    expect(report.filter((r) => r.note?.includes("nicht ausgeführt")).map((r) => r.path)).toEqual(["yaxis[0].min", "now.label", "series[0].name"]);
  });

  it("translates new series options", () => {
    const { config, report } = translateApex({
      ...base,
      all_series_config: { curve: "monotoneCubic" },
      series: [
        { entity: "a", type: "rangeArea", statistics: { period: "day" }, z_index: 2, id: "x" },
        { type: "rangeArea", entity: "b", range: { low: { entity: "l" }, high: { entity: "h" } } },
        { entity: "c", type: "candlestick", offset: "-1span", show: { chart_stats: ["avg", "min", "p95"], header_stats: ["min"], in_tooltip: false } },
      ],
    });
    const [a, b, c] = config.series as Array<Record<string, unknown>>;
    expect((config.all_series_config as Record<string, unknown>).curve).toBe("smooth");
    expect(a).toMatchObject({ band: true });
    expect(a.type).toBeUndefined();
    expect(b.type).toBeUndefined();
    expect(b.range).toBeUndefined();
    expect(c.type).toBeUndefined();
    expect(c.offset).toBe(`-${7 * 24 * 3_600_000}ms`);
    expect(c.show).toEqual({ average: true, extremas: "min", header_stats: ["min"], in_tooltip: false });
    const s = Object.fromEntries(report.map((r) => [r.path, r.status]));
    expect(s["series[0].type"]).toBe("adapted");
    expect(s["series[0].z_index"]).toBe("adapted");
    expect(s["series[0].id"]).toBeUndefined();
    expect(s["series[1].type"]).toBe("unsupported");
    expect(s["series[2].type"]).toBe("unsupported");
    expect(s["series[2].show.chart_stats"]).toBe("adapted");
    expect(s["series[2].show.header_stats"]).toBe("unsupported");
    expect(s["series[2].show.in_tooltip"]).toBe("adapted");
    expect(report.find((r) => r.path === "series[2].show.chart_stats")!.note).toContain("p95");
  });

  it("explains the new main and header options", () => {
    const s = statuses({
      ...base,
      layout: "modern",
      modern_tooltip: { enabled: false },
      downsample: true,
      sync: { group: "a" },
      energy_date_selection: true,
      chart_id: "c",
      config_templates: ["v2"],
      chart_type: "timeline",
      header: { show: true, title: "T", icon: "mdi:flash", mode: "compact", tap_action: { action: "none" } },
      series: [{ entity: "a" }],
    });
    expect(s).toMatchObject({
      layout: "adapted",
      modern_tooltip: "adapted",
      downsample: "adapted",
      sync: "unsupported",
      energy_date_selection: "unsupported",
      chart_id: "unsupported",
      config_templates: "unsupported",
      chart_type: "unsupported",
      "header.icon": "adapted",
      "header.mode": "adapted",
      "header.tap_action": "unsupported",
    });
    expect(translateApex({ ...base, layout: "minimal", series: [{ entity: "a" }] }).config.style).toBe("minimal");
  });

  it("a 3.0 config loads and does not change the original", () => {
    const original = {
      ...base,
      layout: "modern",
      range_selector: { presets: ["today", "last_7d"] },
      all_series_config: { show: { chart_stats: ["avg"] } },
      series: [{ entity: "sensor.a", compare: true, show: { chart_stats: ["max"] } }],
    };
    const copy = JSON.parse(JSON.stringify(original));
    const cfg = normalizeConfig(original);
    expect(original).toEqual(copy);
    expect(cfg.range_buttons).toEqual(["24h", "7d"]);
    expect(cfg.series[0].compare).toBe("7d");
    expect(cfg.series[0].show).toMatchObject({ extremas: "max" });
  });
});
