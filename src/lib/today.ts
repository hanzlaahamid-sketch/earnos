import type { DatabaseSync } from "node:sqlite";

export const todayPKT = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(now);
export interface WorkItem { id: number; title: string; type: string; stage: string; closes_at: string | null; follow_up_on: string | null; next_action: string | null }

const SELECT = "SELECT o.id, o.title, o.type, COALESCE(p.stage,'discovered') stage, o.closes_at, p.follow_up_on, o.next_action FROM opportunities o JOIN pipeline p ON p.opportunity_id=o.id";
const OPEN = "p.stage NOT IN ('won','lost')";

/** What needs the owner's attention. */
export function workQueue(d: DatabaseSync, now = new Date()) {
  const rows = (where: string, order: string, ...a: string[]) => d.prepare(`${SELECT} WHERE ${where} ORDER BY ${order}`).all(...a) as unknown as WorkItem[];
  const iso = now.toISOString();
  return {
    followUps: rows(`${OPEN} AND p.follow_up_on IS NOT NULL AND p.follow_up_on <= ?`, "p.follow_up_on", todayPKT(now)),
    deadlines: rows(`${OPEN} AND p.stage<>'contacted' AND julianday(o.closes_at) > julianday(?) AND julianday(o.closes_at) <= julianday(?) + 7`, "julianday(o.closes_at)", iso, iso),
    drafts: d.prepare("SELECT d.id, d.opportunity_id, d.status, d.subject, o.title FROM drafts d JOIN opportunities o ON o.id=d.opportunity_id WHERE d.status IN ('draft','approved') ORDER BY d.updated_at DESC").all() as unknown as { id: number; opportunity_id: number; status: string; subject: string; title: string }[],
    pipeline: rows("1=1", "julianday(o.closes_at) IS NULL, julianday(o.closes_at)"),
  };
}
