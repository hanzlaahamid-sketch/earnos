import crypto from "node:crypto";

/** An approval is bound to ONE action, ONE recipient and the EXACT content. Change anything -> approval no longer valid. */
export interface ApprovalRequest { action: "send_email" | "submit_bid" | "publish" | "share_data" | "paid_action"; recipient: string; content: string }
export interface Approval extends ApprovalRequest { hash: string; decision: "approved" | "rejected"; consumed: boolean }

export const hashAction = (r: ApprovalRequest) => crypto.createHash("sha256").update(JSON.stringify([r.action, r.recipient.trim().toLowerCase(), r.content])).digest("hex");
export const approve = (r: ApprovalRequest, decision: "approved" | "rejected" = "approved"): Approval => ({ ...r, hash: hashAction(r), decision, consumed: false });

export function canExecute(a: Approval | undefined, r: ApprovalRequest): { ok: boolean; reason: string } {
  if (!a) return { ok: false, reason: "No approval on record" };
  if (a.decision !== "approved") return { ok: false, reason: "Approval was rejected" };
  if (a.consumed) return { ok: false, reason: "Approval already used; request a new one" };
  if (a.hash !== hashAction(r)) return { ok: false, reason: "Action, recipient or content changed after approval" };
  return { ok: true, reason: "Approved for this exact action" };
}
