/** Saved tenders, kept in the visitor's browser and shown on /saved. */
export interface SavedTender { id: number; title: string; closes: string | null; stage?: string }
const KEY = "saved-tenders";

export const readSaved = (): SavedTender[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
export const writeSaved = (v: SavedTender[]) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private window: saving is simply not kept */ } };

/** Still to be sent in and closing within three days, soonest first. */
export const dueSoon = (list: SavedTender[], now = Date.now()) => list
  .filter((t) => { const at = t.closes ? Date.parse(t.closes) : NaN; return at > now && at - now <= 3 * 86_400_000 && !["Submitted", "Won", "Lost"].includes(t.stage ?? ""); })
  .sort((a, b) => Date.parse(a.closes!) - Date.parse(b.closes!));
