import { parseDuration } from "./duration";

export type SpanUnit = "minute" | "hour" | "day" | "week" | "isoWeek" | "month" | "year";

export interface SpanConfig {
  start?: SpanUnit;
  end?: SpanUnit;
  offset?: string;
}

/** Start of the given calendar unit in local time. */
export function startOf(time: number, unit: SpanUnit): number {
  const d = new Date(time);
  switch (unit) {
    case "minute":
      d.setSeconds(0, 0);
      break;
    case "hour":
      d.setMinutes(0, 0, 0);
      break;
    case "day":
      d.setHours(0, 0, 0, 0);
      break;
    case "week":
    case "isoWeek": {
      d.setHours(0, 0, 0, 0);
      const day = d.getDay(); // 0 = Sunday
      const back = unit === "isoWeek" ? (day + 6) % 7 : day;
      d.setDate(d.getDate() - back);
      break;
    }
    case "month":
      d.setHours(0, 0, 0, 0);
      d.setDate(1);
      break;
    case "year":
      d.setHours(0, 0, 0, 0);
      d.setMonth(0, 1);
      break;
  }
  return d.getTime();
}

/** End of the given calendar unit (= start of the next one). */
export function endOf(time: number, unit: SpanUnit): number {
  const start = new Date(startOf(time, unit));
  switch (unit) {
    case "minute":
      start.setMinutes(start.getMinutes() + 1);
      break;
    case "hour":
      start.setHours(start.getHours() + 1);
      break;
    case "day":
      start.setDate(start.getDate() + 1);
      break;
    case "week":
    case "isoWeek":
      start.setDate(start.getDate() + 7);
      break;
    case "month":
      start.setMonth(start.getMonth() + 1);
      break;
    case "year":
      start.setFullYear(start.getFullYear() + 1);
      break;
  }
  return start.getTime();
}

/**
 * Computes the visible time window like apexcharts-card does:
 * - default: the last `graph_span` up to now
 * - span.start: from the start of the current unit, `graph_span` long
 * - span.end: up to the end of the current unit, `graph_span` long
 * - span.offset: shifts the window (e.g. "+1d" for tomorrow)
 */
export function computeWindow(graphSpan: string | undefined, span: SpanConfig | undefined, now = Date.now()): [number, number] {
  const length = parseDuration(graphSpan ?? "24h") ?? 86_400_000;
  let start: number;
  let end: number;
  if (span?.start) {
    start = startOf(now, span.start);
    end = start + length;
  } else if (span?.end) {
    end = endOf(now, span.end);
    start = end - length;
  } else {
    end = now;
    start = end - length;
  }
  const offset = parseDuration(span?.offset) ?? 0;
  return [start + offset, end + offset];
}
