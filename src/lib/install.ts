/** When to offer "add to home screen": from the second visit, and never again once dismissed. */
export interface Seen { visits: number; last: number; dismissed?: boolean }
const GAP = 30 * 60_000;

export const countVisit = (was: Seen | null, now = Date.now()): Seen => (!was ? { visits: 1, last: now } : { ...was, visits: was.visits + (now - was.last > GAP ? 1 : 0), last: now });
export const offer = (s: Seen) => s.visits >= 2 && !s.dismissed;
