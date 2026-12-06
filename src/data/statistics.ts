import type { HassLike, Point } from "./types";

export type StatisticsPeriod = "5minute" | "hour" | "day" | "week" | "month";
export type StatisticsType = "mean" | "min" | "max" | "sum" | "state" | "change";

export interface StatisticsConfig {
  type?: StatisticsType;
  period?: StatisticsPeriod;
  /** Where in the period the point is drawn (apexcharts-card: start, middle, end). */
  align?: "start" | "middle" | "end";
}

interface StatRow {
  start: number;
  end: number;
  mean?: number | null;
  min?: number | null;
  max?: number | null;
  sum?: number | null;
  state?: number | null;
  change?: number | null;
}

/**
 * Loads long-term statistics. They are kept forever by Home Assistant (unlike history,
 * which is purged after 10 days by default), so they are the right source for months and years.
 */
export async function fetchStatistics(
  hass: HassLike,
  statisticId: string,
  start: number,
  end: number,
  cfg: StatisticsConfig = {},
): Promise<Point[]> {
  const type = cfg.type ?? "mean";
  const period = cfg.period ?? "hour";
  const result = await hass.callWS<Record<string, StatRow[]>>({
    type: "recorder/statistics_during_period",
    start_time: new Date(start).toISOString(),
    end_time: new Date(end).toISOString(),
    statistic_ids: [statisticId],
    period,
    types: [type],
  });
  const align = cfg.align ?? "middle";
  return (result?.[statisticId] ?? []).map((row) => {
    const time = align === "start" ? row.start : align === "end" ? row.end : row.start + (row.end - row.start) / 2;
    const value = row[type];
    return [time, typeof value === "number" ? value : null];
  });
}
