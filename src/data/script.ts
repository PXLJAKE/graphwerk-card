/**
 * Expert feature, compatible with apexcharts-card: small JavaScript snippets from the card YAML.
 * They run in the browser of whoever views the dashboard, exactly like in apexcharts-card.
 * Only dashboard admins can write card YAML. This is the only place where Graphwerk executes
 * code from the configuration; everything else is plain data.
 */
import type { HassEntity, HassLike } from "./types";

export type Generator = (entity: HassEntity | undefined, start: Date, end: Date, hass: HassLike) => Promise<unknown>;
export type Transform = (x: unknown, hass: HassLike, entity: unknown) => unknown;

const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (...args: string[]) => Generator;
const cache = new Map<string, unknown>();

function withBody(code: string): string {
  // apexcharts-card accepts both a bare expression and a function body with "return".
  return /\breturn\b/.test(code) ? code : `return (${code});`;
}

export function compileGenerator(code: string): Generator {
  const key = `g|${code}`;
  if (!cache.has(key)) cache.set(key, new AsyncFunction("entity", "start", "end", "hass", withBody(code)));
  return cache.get(key) as Generator;
}

export function compileTransform(code: string): Transform {
  const key = `t|${code}`;
  // eslint-disable-next-line no-new-func -- documented expert feature, see file header
  if (!cache.has(key)) cache.set(key, new Function("x", "hass", "entity", withBody(code)));
  return cache.get(key) as Transform;
}
