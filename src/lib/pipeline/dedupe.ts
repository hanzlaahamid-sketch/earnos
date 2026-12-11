import type { NormalizedOpportunity } from "../types";

export function canonicalUrl(u: string): string {
  try {
    const x = new URL(u);
    x.hash = ""; x.search = "";
    x.hostname = x.hostname.toLowerCase();
    return x.toString().replace(/\/$/, "");
  } catch { return u; }
}

export const normTitle = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/** Deterministic keys, strongest first. Two records are duplicates if ANY key matches. */
export function dedupeKeys(o: Pick<NormalizedOpportunity, "sourceId" | "externalId" | "canonicalUrl" | "issuer" | "title" | "closesAt"> & { referenceNo?: string | null }): string[] {
  const keys = [`src:${o.sourceId}:${o.externalId.toLowerCase()}`, `url:${canonicalUrl(o.canonicalUrl)}`];
  // Reference number is part of the key: two distinct tenders can share issuer, title and closing date.
  if (o.issuer && o.closesAt) keys.push(`attr:${normTitle(o.issuer)}|${normTitle(o.title)}|${o.closesAt.slice(0, 10)}|${normTitle(o.referenceNo ?? "")}`);
  return keys;
}

export function findDuplicates<T extends Parameters<typeof dedupeKeys>[0]>(items: T[]): { unique: T[]; duplicates: { dropped: T; keptKey: string }[] } {
  const seen = new Map<string, T>();
  const unique: T[] = []; const duplicates: { dropped: T; keptKey: string }[] = [];
  for (const it of items) {
    const ks = dedupeKeys(it);
    const hit = ks.find((k) => seen.has(k));
    if (hit) { duplicates.push({ dropped: it, keptKey: hit }); continue; }
    ks.forEach((k) => seen.set(k, it)); unique.push(it);
  }
  return { unique, duplicates };
}
