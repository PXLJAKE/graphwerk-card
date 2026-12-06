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
