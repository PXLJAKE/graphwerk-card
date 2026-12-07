import { beforeEach, describe, expect, it, vi } from "vitest";
import { findSeriesAttributes, pointsFromAttribute } from "../src/data/attribute";
import { DataCache } from "../src/data/cache";
import { parseDuration } from "../src/data/duration";
import { groupPoints } from "../src/data/group";
import { fetchHistory } from "../src/data/history";
import { appendLive, clearSeriesCache, loadSeries } from "../src/data/series";
import { fetchStatistics } from "../src/data/statistics";
import { computeWindow, startOf } from "../src/data/span";
import type { HassLike, Point } from "../src/data/types";

const H = 3_600_000;

function hass(states: HassLike["states"] = {}, ws: (msg: Record<string, unknown>) => unknown = () => ({})): HassLike {
  return { states, callWS: vi.fn(async (msg) => ws(msg)) as HassLike["callWS"] };
}

describe("parseDuration", () => {
  it.each([
    ["24h", 24 * H],
    ["30min", 1_800_000],
    ["1d", 24 * H],
    ["+1d", 24 * H],
    ["-12h", -12 * H],
    ["1h30min", 1.5 * H],
    ["2w", 14 * 24 * H],
  ])("%s", (text, ms) => expect(parseDuration(text)).toBe(ms));

  it("rejects nonsense", () => {
    expect(parseDuration("abc")).toBeNull();
    expect(parseDuration("5 parsecs")).toBeNull();
    expect(parseDuration(undefined)).toBeNull();
  });
});

describe("computeWindow", () => {
  const now = new Date(2026, 11, 6, 15, 30).getTime();

  it("defaults to the last graph_span", () => {
    expect(computeWindow("24h", undefined, now)).toEqual([now - 24 * H, now]);
  });

  it("starts at the beginning of the day with span.start", () => {
    const [start, end] = computeWindow("48h", { start: "day" }, now);
    expect(start).toBe(new Date(2026, 11, 6).getTime());
    expect(end - start).toBe(48 * H);
  });

  it("ends at the end of the day with span.end", () => {
    const [, end] = computeWindow("24h", { end: "day" }, now);
    expect(end).toBe(new Date(2026, 11, 7).getTime());
  });

  it("applies the offset", () => {
    const [start] = computeWindow("24h", { start: "day", offset: "+1d" }, now);
    expect(start).toBe(new Date(2026, 11, 7).getTime());
  });

  it("isoWeek starts on Monday", () => {
    expect(new Date(startOf(now, "isoWeek")).getDay()).toBe(1);
  });
});

describe("fetchHistory", () => {
  it("reads the compressed state history", async () => {
    const h = hass({}, () => ({ "sensor.t": [{ s: "20.5", lu: 1000 }, { s: "unavailable", lu: 2000 }, { s: "21", lu: 3000 }] }));
    expect(await fetchHistory(h, "sensor.t", 0, 4_000_000)).toEqual([
      [1_000_000, 20.5],
      [2_000_000, null],
      [3_000_000, 21],
    ]);
    const msg = (h.callWS as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(msg.no_attributes).toBe(true);
  });

  it("reads an attribute and skips repeated values", async () => {
    const h = hass({}, () => ({
      "climate.x": [
        { s: "heat", a: { current_temperature: 20 }, lu: 1 },
        { s: "idle", a: { current_temperature: 20 }, lu: 2 },
        { s: "heat", a: { current_temperature: 21 }, lu: 3 },
      ],
    }));
    expect(await fetchHistory(h, "climate.x", 0, 10_000, "current_temperature")).toEqual([
      [1000, 20],
      [3000, 21],
    ]);
  });
});

describe("fetchStatistics", () => {
  it("places points in the middle of the period by default", async () => {
    const h = hass({}, () => ({ "sensor.e": [{ start: 0, end: H, change: 1.5 }] }));
    expect(await fetchStatistics(h, "sensor.e", 0, H, { type: "change" })).toEqual([[H / 2, 1.5]]);
  });
});

describe("pointsFromAttribute", () => {
  it("detects Tibber-style price lists", () => {
    const entity = {
      state: "0.3",
      attributes: {
        today: [
          { startsAt: "2026-12-06T01:00:00+01:00", total: 0.31 },
          { startsAt: "2026-12-06T00:00:00+01:00", total: 0.3 },
        ],
      },
    };
    const points = pointsFromAttribute(entity, { attribute: "today", multiply: 100 });
    expect(points.map((p) => p[1])).toEqual([30, 31]);
    expect(points[0][0]).toBe(Date.parse("2026-12-06T00:00:00+01:00"));
  });

  it("reads tuples and nested paths", () => {
    const entity = { state: "", attributes: { forecast: { data: [[1000, 5], [2000, "6"]] } } };
    expect(pointsFromAttribute(entity, { attribute: "forecast.data" })).toEqual([
      [1_000_000, 5],
      [2_000_000, 6],
    ]);
  });

  it("uses explicit keys", () => {
    const entity = { state: "", attributes: { f: [{ period_start: "2026-12-06T10:00:00Z", pv_estimate10: 1.2 }] } };
    expect(pointsFromAttribute(entity, { attribute: "f", value: "pv_estimate10" })[0][1]).toBe(1.2);
  });

  it("finds candidate attributes for the editor", () => {
    const entity = { state: "", attributes: { today: [{ start: "2026-12-06T00:00:00Z", value: 1 }, { start: "2026-12-06T01:00:00Z", value: 2 }], friendly_name: "x", list: ["a", "b"] } };
    expect(findSeriesAttributes(entity)).toEqual(["today"]);
  });
});

describe("groupPoints", () => {
  const start = new Date(2026, 11, 6).getTime();
  const points: Point[] = [
    [start + 10 * 60_000, 1],
    [start + 20 * 60_000, 3],
    [start + 2 * H + 5 * 60_000, 10],
  ];

  it("averages per hour and keeps gaps", () => {
    expect(groupPoints(points, start, start + 3 * H, { func: "avg", duration: "1h", fill: "null" })).toEqual([
      [start, 2],
      [start + H, null],
      [start + 2 * H, 10],
    ]);
  });

  it("fills gaps with the last value", () => {
    const res = groupPoints(points, start, start + 3 * H, { func: "max", duration: "1h", fill: "last" });
    expect(res.map((p) => p[1])).toEqual([3, 3, 10]);
  });

  it("leaves hours that have not started yet empty", () => {
    const hour = Math.floor(Date.now() / H) * H;
    const res = groupPoints([[hour - H + 60_000, 5]], hour - H, hour + 3 * H, { func: "avg", duration: "1h", fill: "last" });
    expect(res.map((p) => p[1])).toEqual([5, 5, null, null]);
  });

  it("returns raw points unchanged", () => {
    expect(groupPoints(points, start, start + 3 * H, undefined)).toBe(points);
  });
});

describe("DataCache", () => {
  it("shares one request and forgets failures", async () => {
    const cache = new DataCache<number>(1000);
    const load = vi.fn(async () => 1);
    await Promise.all([cache.get("a", load, 0), cache.get("a", load, 10)]);
    expect(load).toHaveBeenCalledTimes(1);
    await cache.get("a", load, 2000);
    expect(load).toHaveBeenCalledTimes(2);

    const fail = vi.fn(async () => {
      throw new Error("x");
    });
    await expect(cache.get("b", fail, 0)).rejects.toThrow();
    await Promise.resolve();
    await cache.get("b", load, 1);
    expect(load).toHaveBeenCalledTimes(3);
  });
});

describe("loadSeries", () => {
  beforeEach(() => clearSeriesCache());

  it("shifts a series with offset and inverts it", async () => {
    const h = hass({}, (msg) => {
      const start = Date.parse(msg.start_time as string);
      return { "sensor.p": [{ s: "5", lu: start / 1000 }] };
    });
    const points = await loadSeries(h, { entity: "sensor.p", offset: "-1d", invert: true }, 10 * 24 * H, 11 * 24 * H);
    expect(points).toEqual([[10 * 24 * H, -5]]);
    // "-1d" must request the day before (yesterday drawn on top of today).
    expect(Date.parse((h.callWS as unknown as { mock: { calls: Array<[{ start_time: string }]> } }).mock.calls[0][0].start_time)).toBe(9 * 24 * H);
  });

  it("reads future values from an attribute without calling the backend", async () => {
    const h = hass({ "sensor.price": { state: "1", attributes: { prices: [[1, 2]] } } });
    expect(await loadSeries(h, { entity: "sensor.price", data_path: { attribute: "prices" } }, 0, 1)).toEqual([[1000, 2]]);
    expect(h.callWS).not.toHaveBeenCalled();
  });
});

describe("appendLive", () => {
  it("adds a newer state and ignores older ones", () => {
    const h = hass({ "sensor.t": { state: "22", attributes: {}, last_updated: new Date(5000).toISOString() } });
    const points: Point[] = [[1000, 21]];
    expect(appendLive(points, h, { entity: "sensor.t" })).toEqual([
      [1000, 21],
      [5000, 22],
    ]);
    expect(appendLive([[6000, 21]], h, { entity: "sensor.t" })).toEqual([[6000, 21]]);
  });
});

describe("currentValue", () => {
  it("applies transform and invert like the chart", async () => {
    const { currentValue } = await import("../src/data/series");
    const h = hass({ "sensor.bat": { state: "1500", attributes: {} } });
    expect(currentValue(h, { entity: "sensor.bat", transform: "return -x;" })).toBe(-1500);
    expect(currentValue(h, { entity: "sensor.bat", invert: true })).toBe(-1500);
    expect(currentValue(h, { entity: "sensor.missing" })).toBeNull();
  });
});
