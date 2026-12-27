// In-memory limiter: enough for one server process, which is all SQLite allows anyway.
const hits = new Map<string, { n: number; reset: number }>();

/** Counts a try against `key`; false once it goes over `max` within the window. */
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const cur = hits.get(key);
  if (!cur || cur.reset < now) {
    hits.set(key, { n: 1, reset: now + windowMs });
    return true;
  }
  cur.n++;
  return cur.n <= max;
}
