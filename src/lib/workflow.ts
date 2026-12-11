import type { DatabaseSync } from "node:sqlite";
import { approve, canExecute, hashAction, type Approval, type ApprovalRequest } from "./approvals.ts";

/** Pipeline -> draft -> approval -> "I sent it". Nothing in this app sends anything. */
export const STAGES = ["discovered", "researching", "qualified", "draft_ready", "approved", "contacted", "won", "lost"] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABEL: Record<Stage, string> = { discovered: "New", researching: "Researching", qualified: "Qualified", draft_ready: "Draft ready", approved: "Approved", contacted: "Contacted / submitted", won: "Won", lost: "Lost" };
export const DRAFT_KINDS = { outreach: "Outreach message", proposal: "Proposal", application: "Application" } as const;
export type DraftKind = keyof typeof DRAFT_KINDS;
export interface Draft { id: number; opportunity_id: number; kind: DraftKind; recipient: string; subject: string; body: string; status: "draft" | "approved" | "rejected" | "sent"; created_at: string; updated_at: string }

const now = () => new Date().toISOString();
const exists = (d: DatabaseSync, id: number) => { if (!d.prepare("SELECT 1 FROM opportunities WHERE id=?").get(id)) throw new Error("Record not found"); };
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export const stageOf = (d: DatabaseSync, id: number) =>
  (d.prepare("SELECT stage, follow_up_on FROM pipeline WHERE opportunity_id=?").get(id) as { stage: Stage; follow_up_on: string | null } | undefined) ?? null;

function setStage(d: DatabaseSync, id: number, stage: Stage) {
  d.prepare("INSERT INTO pipeline(opportunity_id,stage,updated_at) VALUES(?,?,?) ON CONFLICT(opportunity_id) DO UPDATE SET stage=excluded.stage, updated_at=excluded.updated_at").run(id, stage, now());
}
/** Automatic moves only go forwards; a manual choice can go anywhere. */
function advance(d: DatabaseSync, id: number, stage: Stage) {
  const cur = stageOf(d, id)?.stage ?? "discovered";
  if (STAGES.indexOf(stage) > STAGES.indexOf(cur)) setStage(d, id, stage);
}

export function saveTracking(d: DatabaseSync, id: number, t: { stage: string; nextAction: string; followUpOn: string; notes: string }) {
  exists(d, id);
  if (!(STAGES as readonly string[]).includes(t.stage)) throw new Error("Unknown stage");
  if (t.followUpOn && !isDate(t.followUpOn)) throw new Error("Follow-up must be a date");
  setStage(d, id, t.stage as Stage);
  d.prepare("UPDATE pipeline SET follow_up_on=? WHERE opportunity_id=?").run(t.followUpOn || null, id);
  d.prepare("UPDATE opportunities SET next_action=?, notes=? WHERE id=?").run(t.nextAction.trim().slice(0, 300) || null, t.notes.trim().slice(0, 4000) || null, id);
}
export function markVerified(d: DatabaseSync, id: number) {
  exists(d, id);
  d.prepare("UPDATE opportunities SET verified_at=? WHERE id=?").run(now(), id);
}

/** Plain templates (no AI). Square brackets mark what the owner must fill in before approval. */
export function draftTemplate(kind: DraftKind, o: { title: string; issuer: string | null; contact_name: string | null; canonical_url: string }) {
  const hello = `Assalam-o-Alaikum ${o.contact_name ?? "[contact name]"},`;
  const ref = `"${o.title}"${o.issuer ? ` (${o.issuer})` : ""}${o.canonical_url ? `\n${o.canonical_url}` : ""}`;
  const sign = "\n\nRegards,\n[your name]\n[your phone or email]";
  if (kind === "proposal") return { subject: `Proposal: ${o.title}`, body: `${hello}\n\nRegarding ${ref}\n\nWhat I understand you need:\n[one or two sentences]\n\nWhat I will deliver:\n[scope]\n\nTimeline: [dates]\nPrice and payment terms: [amount and terms]\nRelevant experience: [only what is true]${sign}` };
  if (kind === "application") return { subject: `Application: ${o.title}`, body: `${hello}\n\nI would like to apply for ${ref}\n\nWhy I fit: [only what is true]\nExamples of similar work: [links or description]\nAvailability: [dates]\nRate: [amount]${sign}` };
  return { subject: `About ${o.title}`, body: `${hello}\n\nI am writing about ${ref}\n\n[one genuine detail about their work, and how you can help]\n\nWould a short call or a sample be useful? If not, just say so and I will not follow up again.${sign}` };
}

export const listDrafts = (d: DatabaseSync, opportunityId: number) =>
  d.prepare("SELECT * FROM drafts WHERE opportunity_id=? ORDER BY id DESC").all(opportunityId) as unknown as Draft[];
const getDraft = (d: DatabaseSync, id: number) => {
  const r = d.prepare("SELECT * FROM drafts WHERE id=?").get(id) as unknown as Draft | undefined;
  if (!r) throw new Error("Draft not found");
  return r;
};

export function createDraft(d: DatabaseSync, opportunityId: number, kind: string): number {
  const o = d.prepare("SELECT title, issuer, contact_name, contact_email, canonical_url FROM opportunities WHERE id=?").get(opportunityId) as { title: string; issuer: string | null; contact_name: string | null; contact_email: string | null; canonical_url: string } | undefined;
  if (!o) throw new Error("Record not found");
  if (!Object.hasOwn(DRAFT_KINDS, kind)) throw new Error("Unknown draft type");
  const t = draftTemplate(kind as DraftKind, o);
  const at = now();
  return Number(d.prepare("INSERT INTO drafts(opportunity_id,kind,recipient,subject,body,status,created_at,updated_at) VALUES(?,?,?,?,?,'draft',?,?)").run(opportunityId, kind, o.contact_email ?? "", t.subject, t.body, at, at).lastInsertRowid);
}

/** Any edit puts the draft back to 'draft', so the earlier approval no longer applies. */
export function updateDraft(d: DatabaseSync, draftId: number, f: { recipient: string; subject: string; body: string }) {
  const cur = getDraft(d, draftId);
  if (cur.status === "sent") throw new Error("This was already sent and is kept as a record");
  const next = { recipient: f.recipient.trim().slice(0, 300), subject: f.subject.trim().slice(0, 300), body: f.body.replace(/\r\n/g, "\n").trim().slice(0, 10000) };
  if (next.recipient === cur.recipient && next.subject === cur.subject && next.body === cur.body) return;
  d.prepare("UPDATE drafts SET recipient=?,subject=?,body=?,status='draft',updated_at=? WHERE id=?").run(next.recipient, next.subject, next.body, now(), draftId);
}

const request = (x: Draft): ApprovalRequest => ({ action: x.kind === "outreach" ? "send_email" : "submit_bid", recipient: x.recipient, content: `${x.subject}\n\n${x.body}` });

export function decideDraft(d: DatabaseSync, draftId: number, decision: "approved" | "rejected") {
  const x = getDraft(d, draftId);
  if (x.status === "sent") throw new Error("This was already sent");
  if (decision === "approved") {
    if (!x.recipient) throw new Error("Add who this goes to before approving");
    const gap = /\[[^\]\n]+\]/.exec(`${x.subject}\n${x.body}`);
    if (gap) throw new Error(`Fill in ${gap[0]} before approving`);
  }
  const a = approve(request(x), decision);
  d.prepare("INSERT INTO approvals(draft_id,action,recipient,content_hash,decision,decided_at) VALUES(?,?,?,?,?,?)").run(x.id, a.action, a.recipient, a.hash, decision, now());
  d.prepare("UPDATE drafts SET status=?, content_hash=?, updated_at=? WHERE id=?").run(decision, a.hash, now(), x.id);
  if (decision === "approved") advance(d, x.opportunity_id, "approved");
}

/** The owner sends it by hand, then records that here. Uses up the approval. */
export function markSent(d: DatabaseSync, draftId: number) {
  const x = getDraft(d, draftId);
  const row = d.prepare("SELECT id, action, recipient, content_hash, decision, consumed_at FROM approvals WHERE draft_id=? ORDER BY id DESC LIMIT 1").get(x.id) as { id: number; action: ApprovalRequest["action"]; recipient: string; content_hash: string; decision: Approval["decision"]; consumed_at: string | null } | undefined;
  const a: Approval | undefined = row && { action: row.action, recipient: row.recipient, content: "", hash: row.content_hash, decision: row.decision, consumed: !!row.consumed_at };
  const check = canExecute(a, request(x));
  if (!check.ok) throw new Error(check.reason);
  d.prepare("UPDATE approvals SET consumed_at=? WHERE id=?").run(now(), row!.id);
  d.prepare("UPDATE drafts SET status='sent', content_hash=?, updated_at=? WHERE id=?").run(hashAction(request(x)), now(), x.id);
  advance(d, x.opportunity_id, "contacted");
}
