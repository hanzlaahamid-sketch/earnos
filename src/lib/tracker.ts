/** Rows of the thing a business keeps track of, in the visitor's browser. */
import type { Track } from "./desks";

export interface Row { id: number; values: Record<string, string>; stage: number }

/** A row is finished once it reaches the last stage. */
export const finished = (r: Row, t: Track) => r.stage >= t.stages.length - 1;
export function total(rows: Row[], t: Track) {
  if (!t.total) return null;
  const n = (v: string | undefined) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const { plus, minus = [], openOnly } = t.total;
  return rows.filter((r) => !openOnly || !finished(r, t)).reduce((sum, r) => sum + n(r.values[plus]) - minus.reduce((a, k) => a + n(r.values[k]), 0), 0);
}
/** Unfinished first, the nearest date on top. */
export const ordered = (rows: Row[], t: Track) => [...rows].sort((a, b) => Number(finished(a, t)) - Number(finished(b, t)) || (a.values.due || "9999").localeCompare(b.values.due || "9999"));
