import type { NormalizedOpportunity, OppStatus } from "../types";

/**
 * Status is derived from source-printed status AND the closing time — never from "we fetched it recently".
 * A record is only "active" if the source says Published and the closing time is in the future.
 */
export function deriveStatus(o: Pick<NormalizedOpportunity, "sourceStatus" | "closesAt" | "verification">, now = new Date()): OppStatus {
  const s = (o.sourceStatus ?? "").toLowerCase();
  if (/withdraw|cancel/.test(s)) return "withdrawn";
  if (/award/.test(s)) return "awarded";
  if (/amend|corrigend/.test(s)) return "amended";
  if (!o.closesAt) return "unverified";
  if (new Date(o.closesAt).getTime() <= now.getTime()) return "expired";
  if (/publish|active|open/.test(s)) return "active";
  return "unverified";
}

export function daysUntil(iso: string | null, now = new Date()): number | null {
  if (!iso) return null;
  return (new Date(iso).getTime() - now.getTime()) / 86_400_000;
}
