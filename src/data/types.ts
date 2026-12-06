/** One data point: timestamp in ms and value (null = gap). */
export type Point = [number, number | null];

/** Minimal subset of the Home Assistant frontend object that the data layer needs. */
export interface HassEntity {
  entity_id?: string;
  state: string;
  attributes: Record<string, unknown>;
  last_updated?: string;
  last_changed?: string;
}

export interface HassLike {
  states: Record<string, HassEntity>;
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
}

/** Converts a state or attribute value to a number; anything not numeric becomes null. */
export function toNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value !== "string" || value.trim() === "") return null;
  if (value === "on" || value === "open" || value === "home") return 1;
  if (value === "off" || value === "closed" || value === "not_home") return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
