import { describe, expect, it } from "vitest";
import { applyCalc, calcUnit, normalizeCalc } from "../src/data/calc";
import type { Point } from "../src/data/types";

const H = 3_600_000;
const hourly = (values: Array<number | null>): Point[] => values.map((v, i) => [i * H, v]);
const values = (points: Point[]) => points.map((p) => (p[1] === null ? null : Math.round(p[1] * 1000) / 1000));

describe("calc", () => {
  it("accepts a name, an object or a list and drops unknown steps", () => {
    expect(normalizeCalc("change")).toEqual([{ type: "change" }]);
    expect(normalizeCalc([{ type: "moving_average", window: "30min" }, "nonsense", "sum"])).toEqual([{ type: "moving_average", window: "30min" }, { type: "sum" }]);
    expect(normalizeCalc(undefined)).toEqual([]);
  });

  it("moving_average looks back over the window", () => {
    expect(values(applyCalc(hourly([0, 10, 20, 30]), { type: "moving_average", window: "2h" }))).toEqual([0, 5, 15, 25]);
    expect(values(applyCalc(hourly([10, null, 30]), { type: "moving_average", window: "3h" }))).toEqual([10, null, 20]);
  });

  it("change is the rate per hour and restarts after a gap", () => {
    const out = applyCalc([[0, 20], [H / 2, 21], [H, 19], [2 * H, null], [3 * H, 5], [4 * H, 6]], "change");
    expect(out).toEqual([[H / 2, 2], [H, -4], [2 * H, null], [4 * H, 1]]);
    expect(values(applyCalc(hourly([0, 60]), { type: "change", per: "1min" }))).toEqual([1]);
  });

  it("sum, delta and integral", () => {
    expect(values(applyCalc(hourly([1, 2, null, 3]), "sum"))).toEqual([1, 3, null, 6]);
    expect(values(applyCalc(hourly([5, 7, 4]), "delta"))).toEqual([0, 2, -1]);
    // 1000 W for one hour, then 500 W for one hour = 1000 Wh, 1500 Wh.
    expect(values(applyCalc(hourly([1000, 500, 0]), "integral"))).toEqual([0, 1000, 1500]);
  });

  it("trend is the best-fitting straight line", () => {
    expect(values(applyCalc(hourly([1, 3, 2, 4, 3, 5]), "trend"))).toEqual([1.429, 4.571]);
    expect(applyCalc(hourly([1]), "trend")).toEqual([]);
  });

  it("steps run one after the other", () => {
    expect(values(applyCalc(hourly([0, 10, 20, 30]), [{ type: "moving_average", window: "2h" }, "change"]))).toEqual([5, 10, 10]);
  });

  it("units follow the calculation", () => {
    expect(calcUnit("°C", "change")).toBe("°C/h");
    expect(calcUnit("W", "integral")).toBe("Wh");
    expect(calcUnit("%", { type: "change", per: "1d" })).toBe("%/d");
    expect(calcUnit("°C", "moving_average")).toBe("°C");
  });
});
