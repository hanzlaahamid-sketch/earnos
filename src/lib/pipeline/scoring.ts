import type { NormalizedOpportunity, ScoreResult } from "../types";
import { deriveStatus, daysUntil } from "./status";

/** The owner's actual capabilities. Edit here (later: a settings table). Unknown eligibility is never assumed to be satisfied. */
export interface OwnerProfile { preferredCategories: string[]; minValuePkr: number; goodValuePkr: number; registeredWithPEC: boolean | null }
export const DEFAULT_PROFILE: OwnerProfile = { preferredCategories: ["Works", "Services"], minValuePkr: 1_000_000, goodValuePkr: 50_000_000, registeredWithPEC: null };

/**
 * Transparent 100-point ranking aid (NOT a probability of winning):
 * credibility 25 · fit/eligibility 20 · economics 20 · demand 15 · freshness 10 · contactability 10.
 * Hard disqualifiers are reported separately from the number.
 */
export function scoreOpportunity(o: NormalizedOpportunity, profile: OwnerProfile = DEFAULT_PROFILE, now = new Date()): ScoreResult {
  const missing = [...o.missing];
  const disqualified: string[] = [];
  const status = deriveStatus(o, now);
  if (status === "expired") disqualified.push("Closing time has passed");
  if (status === "withdrawn") disqualified.push("Withdrawn by the issuer");
  if (status === "awarded") disqualified.push("Already awarded");

  // 1. Source credibility & evidence (25)
  const cred: string[] = []; let c = 0;
  if (/ppra|gov\.pk|\.gov\b/.test(o.canonicalUrl)) { c += 14; cred.push("Official government source (+14)"); } else { c += 5; cred.push("Non-official source (+5)"); }
  if (o.verification === "detail_verified") { c += 5; cred.push("Detail page checked (+5)"); } else cred.push("Only list page seen (+0)");
  if (o.externalId) { c += 3; cred.push("Source tender ID preserved (+3)"); }
  if (o.closesAt) { c += 3; cred.push("Explicit closing date (+3)"); }

  // 2. Fit & eligibility (20) — eligibility is unknown until documents are read
  const fit: string[] = []; let f = 0;
  if (o.procurementCategory && profile.preferredCategories.includes(o.procurementCategory)) { f += 10; fit.push(`Category '${o.procurementCategory}' matches owner focus (+10)`); }
  else if (o.module === "construction") { f += 6; fit.push("Construction-related by heuristic (+6)"); }
  else fit.push("Category not in owner focus (+0)");
  if (o.nature === "Local") { f += 4; fit.push("Local (Pakistan) procurement (+4)"); }
  if (profile.registeredWithPEC === null) { missing.push("Owner registration status (e.g. PEC/ tax) not configured — eligibility unresolved"); fit.push("Eligibility unresolved (+0 of 6)"); }
  else if (profile.registeredWithPEC) { f += 6; fit.push("Owner registrations on file (+6)"); }

  // 3. Potential economics (20) — only from explicitly published values
  const eco: string[] = []; let e = 0;
  if (o.estimatedValue && o.currency === "PKR") {
    const v = o.estimatedValue;
    if (v < profile.minValuePkr) { e = 4; eco.push("Published value below minimum worthwhile size (+4)"); }
    else if (v >= profile.goodValuePkr) { e = 20; eco.push("Published value at or above target (+20)"); }
    else { e = 8 + Math.round(12 * ((v - profile.minValuePkr) / (profile.goodValuePkr - profile.minValuePkr))); eco.push(`Published value Rs ${v.toLocaleString()} scaled (+${e})`); }
  } else eco.push("No published value — economics not scored (+0)");

  // 4. Evidence of demand (15) — a named public buyer with a live notice is direct evidence of demand
  const dem: string[] = []; let d = 0;
  if (o.issuer) { d += 10; dem.push("Named public buyer with a published notice (+10)"); }
  if (o.sourceStatus && /publish/i.test(o.sourceStatus)) { d += 5; dem.push("Source status: Published (+5)"); }

  // 5. Freshness & timing (10)
  const fr: string[] = []; let t = 0; const left = daysUntil(o.closesAt, now);
  if (left === null) fr.push("No closing date (+0)");
  else if (left <= 0) fr.push("Closed (+0)");
  else if (left >= 14) { t = 10; fr.push(`${left.toFixed(0)} days to prepare (+10)`); }
  else if (left >= 7) { t = 8; fr.push(`${left.toFixed(0)} days to prepare (+8)`); }
  else if (left >= 3) { t = 5; fr.push(`Only ${left.toFixed(0)} days left (+5)`); }
  else { t = 2; fr.push("Under 3 days left (+2)"); }

  // 6. Contactability & next action (10)
  const con: string[] = []; let k = 0;
  if (o.contactEmail) { k += 5; con.push("Public contact email on the notice (+5)"); } else missing.push("No contact email captured");
  if (o.contactName) { k += 2; con.push("Named contact person (+2)"); }
  k += 3; con.push("Original notice URL available for the next action (+3)");

  const breakdown = [
    { key: "credibility", label: "Source credibility & evidence", points: Math.min(25, c), max: 25, notes: cred },
    { key: "fit", label: "Fit & eligibility", points: Math.min(20, f), max: 20, notes: fit },
    { key: "economics", label: "Potential economics", points: Math.min(20, e), max: 20, notes: eco },
    { key: "demand", label: "Evidence of demand", points: Math.min(15, d), max: 15, notes: dem },
    { key: "freshness", label: "Freshness & timing", points: Math.min(10, t), max: 10, notes: fr },
    { key: "contact", label: "Contactability & next action", points: Math.min(10, k), max: 10, notes: con },
  ];
  return { total: breakdown.reduce((a, b) => a + b.points, 0), breakdown, missing: [...new Set(missing)], disqualified };
}

/** Which engagement lane is supportable? Never suggests a direct bid when eligibility is unresolved. */
export function suggestLane(o: NormalizedOpportunity, profile: OwnerProfile = DEFAULT_PROFILE): { lane: "direct_bid" | "research_only"; reason: string } {
  if (profile.registeredWithPEC === true && o.verification === "detail_verified") return { lane: "direct_bid", reason: "Registrations on file and documents checked — confirm requirements before bidding." };
  return { lane: "research_only", reason: "Eligibility not confirmed. Read the tender documents; consider an eligible partnership before any bid. No subcontracting claim is made." };
}
