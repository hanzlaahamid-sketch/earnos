/**
 * How well an open notice suits a business, from what the notice itself shows. It ranks what to read first;
 * it says nothing about the chance of winning, and every point comes with its reason.
 */
import type { Trade } from "./trades.ts";

export interface Rankable { title: string | null; location: string | null; procurement_category: string | null; closes_at: string | null; verification: string; last_checked_at: string }

export function fit(o: Rankable, trade: Trade, city = "", now = new Date()) {
  const reasons: string[] = [];
  let score = 0;
  const title = (o.title ?? "").toLowerCase();
  const words = trade.words.filter((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(title));
  if (words.length) { score += Math.min(45, 30 + (words.length - 1) * 8); reasons.push(`title mentions ${words.slice(0, 3).join(", ")}`); }
  if (o.procurement_category && trade.categories.includes(o.procurement_category)) { score += 20; reasons.push(`listed as ${o.procurement_category}`); }
  if (city && (o.location ?? "").toLowerCase().includes(city.toLowerCase())) { score += 20; reasons.push(`in ${city}`); }
  const days = o.closes_at ? (new Date(o.closes_at).getTime() - now.getTime()) / 86_400_000 : null;
  if (days === null) reasons.push("no closing date shown");
  else if (days < 3) { score -= 15; reasons.push("closes in under 3 days, little time to prepare"); }
  else if (days <= 21) { score += 15; reasons.push(`${Math.floor(days)} days to prepare`); }
  else { score += 8; reasons.push(`${Math.floor(days)} days away`); }
  if (now.getTime() - new Date(o.last_checked_at).getTime() > 3 * 86_400_000) { score -= 10; reasons.push("not re-checked for over 3 days"); }
  return { score: Math.max(0, Math.min(100, score)), reasons };
}

export const rank = <T extends Rankable>(rows: T[], trade: Trade, city = "", now = new Date()) =>
  rows.map((o) => ({ o, ...fit(o, trade, city, now) })).sort((a, b) => b.score - a.score || String(a.o.closes_at ?? "9").localeCompare(String(b.o.closes_at ?? "9")));

/** The notices in one city, in the order given. Sources write "Lahore - Pakistan", so the name only has to appear. */
export const inCity = <T extends { location: string | null }>(rows: T[], city: string) => (city ? rows.filter((o) => (o.location ?? "").toLowerCase().includes(city.toLowerCase())) : []);
