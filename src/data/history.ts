import { toNumber, type HassLike, type Point } from "./types";

// Compressed history format of the "history/history_during_period" websocket command.
interface CompressedState {
  s: string; // state
  a?: Record<string, unknown>; // attributes (only when requested)
  lu: number; // last_updated, seconds
  lc?: number; // last_changed, seconds (only when it differs from lu)
}

/**
 * Loads the recorded history of one entity (state or one attribute) between start and end.
 * Attributes are only requested when needed, which keeps the response small.
 */
export async function fetchHistory(
  hass: HassLike,
  entityId: string,
  start: number,
  end: number,
  attribute?: string,
  transform?: (raw: unknown, row: { state: string; attributes?: Record<string, unknown> }) => number | null,
): Promise<Point[]> {
  const result = await hass.callWS<Record<string, CompressedState[]>>({
    type: "history/history_during_period",
    start_time: new Date(start).toISOString(),
    end_time: new Date(end).toISOString(),
    entity_ids: [entityId],
    // A transform may read attributes of the history entry, so they are loaded then too.
    minimal_response: !attribute && !transform,
    no_attributes: !attribute && !transform,
    significant_changes_only: false,
  });
  const rows = result?.[entityId] ?? [];
  const points: Point[] = [];
  for (const row of rows) {
    const raw = attribute ? row.a?.[attribute] : row.s;
    // Attribute history repeats unchanged values on every state change: skip duplicates.
    const value = transform ? transform(raw, { state: row.s, attributes: row.a }) : toNumber(raw);
    const time = Math.round((row.lu ?? row.lc ?? 0) * 1000);
    const last = points[points.length - 1];
    if (attribute && last && last[1] === value) continue;
    points.push([time, value]);
  }
  return points;
}
