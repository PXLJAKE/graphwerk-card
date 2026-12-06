import { describe, expect, it } from "vitest";
import { addSeries, clean, currentReport, importApex, moveSeries, removeSeries, setPath, updateSeries } from "../src/editor/model";
import { normalizeConfig } from "../src/config";

const base = { type: "custom:graphwerk-card", series: [{ entity: "sensor.a" }, { entity: "sensor.b" }] };

describe("editor model", () => {
  it("sets and removes nested values without empty leftovers", () => {
    const c = setPath(base, "header.title", "Strom");
    expect(c.header).toEqual({ title: "Strom" });
    expect(setPath(c, "header.title", undefined).header).toBeUndefined();
    expect(base).not.toHaveProperty("header");
  });

  it("adds, moves, updates and removes series", () => {
    let c = addSeries(base, "sensor.c");
    expect(c.series?.map((s) => s.entity)).toEqual(["sensor.a", "sensor.b", "sensor.c"]);
    c = moveSeries(c, 2, -1);
    expect(c.series?.map((s) => s.entity)).toEqual(["sensor.a", "sensor.c", "sensor.b"]);
    expect(moveSeries(c, 0, -1)).toBe(c);
    c = updateSeries(c, 0, { name: "A", color: undefined });
    expect(c.series?.[0]).toEqual({ entity: "sensor.a", name: "A" });
    c = removeSeries(c, 1);
    expect(c.series?.map((s) => s.entity)).toEqual(["sensor.a", "sensor.b"]);
  });

  it("clean drops empty strings and objects", () => {
    expect(clean({ a: "", b: {}, c: { d: undefined }, e: 0, f: false })).toEqual({ e: 0, f: false });
  });

  it("imports apexcharts-card YAML with a report", () => {
    const r = importApex(`type: custom:apexcharts-card
graph_span: 48h
update_delay: 2s
apex_config:
  chart:
    height: 220px
series:
  - entity: sensor.price
    type: column
    show:
      datalabels: true
`);
    expect(r.error).toBeUndefined();
    expect(r.config?.type).toBe("custom:graphwerk-card");
    expect(r.config?.height).toBe(220);
    expect(r.report.map((i) => i.path)).toEqual(expect.arrayContaining(["update_delay", "series[0].show.datalabels"]));
  });

  it("explains invalid input", () => {
    expect(importApex("a: [").error).toMatch(/kein gültiges YAML/);
    expect(importApex("foo: 1").error).toMatch(/series/);
  });

  it("reports leftovers in the current config only when relevant", () => {
    expect(currentReport(base)).toEqual([]);
    expect(currentReport({ ...base, update_delay: "1s" }).map((r) => r.path)).toEqual(["update_delay"]);
  });

  it("a freshly added empty series does not break the card", () => {
    expect(normalizeConfig({ ...base, series: [...base.series, {}] }).series).toHaveLength(2);
  });
});
