import { describe, expect, it } from "vitest";
import { ConfigError, normalizeConfig } from "../src/config";

describe("normalizeConfig", () => {
  it("accepts an apexcharts-card style config", () => {
    const cfg = normalizeConfig({
      type: "custom:graphwerk-card",
      graph_span: "48h",
      series: [{ entity: "sensor.price", type: "column" }],
    });
    expect(cfg.graph_span).toBe("48h");
    expect(cfg.series[0].entity).toBe("sensor.price");
  });

  it("defaults graph_span to 24h", () => {
    expect(normalizeConfig({ type: "x", series: [{ entity: "sensor.a" }] }).graph_span).toBe("24h");
  });

  it("rejects a config without series", () => {
    expect(() => normalizeConfig({ type: "x" })).toThrow(ConfigError);
  });

  it("names the series that has no entity", () => {
    expect(() => normalizeConfig({ type: "x", series: [{ entity: "sensor.a" }, { name: "x" }] })).toThrow(/Reihe 2/);
  });
});
