/** Saved searches, kept in the visitor's browser and shown on /alerts. */
export interface Alert { id: number; q: string; category: string; since: string }
const KEY = "earnos:alerts";

export const readAlerts = (): Alert[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
export const writeAlerts = (list: Alert[]) => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private window */ } };
export const sameSearch = (a: { q: string; category: string }, b: { q: string; category: string }) => a.q.toLowerCase() === b.q.toLowerCase() && a.category === b.category;

/** The list with this search in it once. A week back, so there is something to see at once; ten are kept. */
export function withSearch(list: Alert[], q: string, category: string, now = Date.now()): Alert[] {
  const search = { q: q.trim(), category };
  if ((!search.q && !category) || list.some((a) => sameSearch(a, search))) return list;
  return [...list, { id: now, ...search, since: new Date(now - 7 * 86_400_000).toISOString() }].slice(-10);
}
