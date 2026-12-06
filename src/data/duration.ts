// Duration strings as used by apexcharts-card: "24h", "30min", "2d", "1w", "+1d", "-12h", "1month".
const UNITS: Record<string, number> = {
  ms: 1,
  s: 1000,
  sec: 1000,
  second: 1000,
  seconds: 1000,
  m: 60_000,
  min: 60_000,
  minute: 60_000,
  minutes: 60_000,
  h: 3_600_000,
  hr: 3_600_000,
  hour: 3_600_000,
  hours: 3_600_000,
  d: 86_400_000,
  day: 86_400_000,
  days: 86_400_000,
  w: 604_800_000,
  week: 604_800_000,
  weeks: 604_800_000,
  month: 2_592_000_000,
  months: 2_592_000_000,
  y: 31_536_000_000,
  year: 31_536_000_000,
  years: 31_536_000_000,
};

/** Parses a duration to milliseconds. Returns null when the text is not a valid duration. */
export function parseDuration(text: string | undefined | null): number | null {
  if (typeof text !== "string") return null;
  const trimmed = text.trim();
  const match = /^([+-]?)\s*((?:\d+(?:\.\d+)?\s*[a-z]+\s*)+)$/i.exec(trimmed);
  if (!match) return null;
  const sign = match[1] === "-" ? -1 : 1;
  let total = 0;
  for (const part of match[2].matchAll(/(\d+(?:\.\d+)?)\s*([a-z]+)/gi)) {
    const unit = UNITS[part[2].toLowerCase()];
    if (unit === undefined) return null;
    total += Number(part[1]) * unit;
  }
  return sign * total;
}
