/**
 * When a visitor was last here, so "new" means new to them. Kept in a cookie in their browser as
 * "since.last": `last` is the latest page view, `since` is where the previous visit ended.
 */
const GAP = 30 * 60_000;

const read = (cookie: string) => { const [since, last] = cookie.split(".").map(Number); return since > 0 && last > 0 ? { since, last } : null; };

/** The moment to count new things from, or null for someone never seen before. */
export function newFrom(cookie: string, now = Date.now()): number | null {
  const v = read(cookie);
  return v ? (now - v.last > GAP ? v.last : v.since) : null;
}

/** What to store after this page view. A quiet half hour ends a visit. */
export const nextVisit = (cookie: string, now = Date.now()) => `${newFrom(cookie, now) ?? now}.${now}`;
