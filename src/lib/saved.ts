import type { DatabaseSync } from "node:sqlite";

export interface SavedSearch { id: number; name: string; q: string; type: string; seen_at: string; fresh: number }
const WHERE = "o.is_test=0 AND o.status='active' AND (s.type='' OR o.type=s.type) AND (s.q='' OR o.title LIKE '%'||s.q||'%' OR o.issuer LIKE '%'||s.q||'%' OR o.location LIKE '%'||s.q||'%' OR o.sector LIKE '%'||s.q||'%')";

export function saveSearch(d: DatabaseSync, name: string, q: string, type: string, now = new Date()) {
  const clean = { q: q.trim().slice(0, 80), type: type.trim() };
  if (!clean.q && !clean.type) throw new Error("Search for a word or pick a type first");
  d.prepare("INSERT INTO saved_searches(name,q,type,seen_at) VALUES(?,?,?,?)").run(name.trim().slice(0, 80) || clean.q || clean.type, clean.q, clean.type, now.toISOString());
}
/** "fresh" counts matches first seen since the search was last marked seen. */
export const listSearches = (d: DatabaseSync) => d.prepare(`SELECT s.*, (SELECT COUNT(*) FROM opportunities o WHERE ${WHERE} AND o.first_seen_at > s.seen_at) fresh FROM saved_searches s ORDER BY s.name`).all() as unknown as SavedSearch[];
export const freshMatches = (d: DatabaseSync, id: number) => d.prepare(`SELECT o.id, o.title, o.issuer FROM opportunities o, saved_searches s WHERE s.id=? AND ${WHERE} AND o.first_seen_at > s.seen_at ORDER BY o.first_seen_at DESC LIMIT 5`).all(id) as unknown as { id: number; title: string; issuer: string | null }[];
export const markSeen = (d: DatabaseSync, id: number, now = new Date()) => { d.prepare("UPDATE saved_searches SET seen_at=? WHERE id=?").run(now.toISOString(), id); };
export const deleteSearch = (d: DatabaseSync, id: number) => { d.prepare("DELETE FROM saved_searches WHERE id=?").run(id); };
