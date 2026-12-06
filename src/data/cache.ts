/**
 * Small shared cache: two cards showing the same sensor over the same window load it only once.
 * In-flight requests are shared too. Entries expire after `ttl` ms; the cache is size-limited.
 */
export class DataCache<T> {
  private entries = new Map<string, { at: number; value: Promise<T> }>();

  constructor(
    private readonly ttl = 60_000,
    private readonly maxEntries = 100,
  ) {}

  get(key: string, load: () => Promise<T>, now = Date.now()): Promise<T> {
    const hit = this.entries.get(key);
    if (hit && now - hit.at < this.ttl) return hit.value;
    const value = load();
    this.entries.set(key, { at: now, value });
    // A failed request must not stay in the cache.
    value.catch(() => {
      if (this.entries.get(key)?.value === value) this.entries.delete(key);
    });
    if (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) this.entries.delete(oldest);
    }
    return value;
  }

  clear(): void {
    this.entries.clear();
  }
}
