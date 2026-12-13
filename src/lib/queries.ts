import "server-only";
import { getDb } from "./db";
import { deriveStatus } from "./pipeline/status";
import { manualStatus } from "./leads";
import { countryName } from "./geo/place";
import type { OppStatus, OppType } from "./types";

/** Public pages see government tenders only. Every other type is private unless the caller is owner-only code. */
const PUBLIC_ONLY = "source_id IN ('ppra-active-tenders','worldbank')";
/** Government tenders of one country: PPRA is Pakistan; World Bank rows carry the country name. */
const tendersOf = (cc: string) => (cc === "PK" ? "(source_id='ppra-active-tenders' OR (source_id='worldbank' AND location=?))" : "(source_id='worldbank' AND location=?)");

export interface OppRow {
  id: number; source_id: string; external_id: string; canonical_url: string; title: string; issuer: string | null; office: string | null; location: string | null;
  module: string; sector: string | null; procurement_category: string | null; procurement_type: string | null; procurement_method: string | null; nature: string | null;
  reference_no: string | null; source_status: string | null; status: OppStatus; published_at: string | null; closes_at: string | null; closing_timezone: string | null;
  estimated_value: number | null; currency: string | null; bid_security: string | null; document_fee: string | null; contact_name: string | null; contact_email: string | null;
  type: OppType; next_action: string | null; notes: string | null; verified_at: string | null;
  source_name: string | null;
  verification: string; classification_basis: string; missing_json: string; first_seen_at: string; last_checked_at: string; last_changed_at: string; score: number; score_json: string;
}
export interface Filters { country?: string; type?: string; q?: string; module?: string; status?: string; category?: string; page?: number }
const PAGE = 25;

export function listOpportunities(f: Filters, withScore = false, includePrivate = false) {
  const db = getDb(); const w: string[] = ["is_test=0"]; const a: (string | number)[] = [];
  if (!includePrivate) w.push(PUBLIC_ONLY);
  if (f.country && /^[A-Z]{2}$/.test(f.country)) {
    const mine = tendersOf(f.country);
    w.push(includePrivate ? `(${mine} OR source_id='manual' OR (source_id IN ('remotive','jobicy','freelancer') AND open_to(location,?)=1))` : mine);
    a.push(countryName(f.country));
    if (includePrivate) a.push(f.country);
  }
  if (f.module === "construction" || f.module === "business") { w.push("module=?"); a.push(f.module); }
  const st = f.status ?? "active";
  const past = "closes_at IS NOT NULL AND julianday(closes_at) <= julianday('now')";
  if (st === "active") w.push(`status='active' AND NOT (${past})`);
  else if (st === "expired") w.push(`(status='expired' OR (status='active' AND ${past}))`);
  else if (st !== "all") { w.push("status=?"); a.push(st); }
  if (f.type && includePrivate) { w.push("type=?"); a.push(f.type); }
  if (f.category) { w.push("procurement_category=?"); a.push(f.category); }
  if (f.q) { w.push("(title LIKE ? OR issuer LIKE ? OR external_id LIKE ? OR reference_no LIKE ? OR location LIKE ? OR sector LIKE ?)"); const q = `%${f.q.slice(0, 80)}%`; a.push(q, q, q, q, q, q); }
  const where = w.join(" AND ");
  const total = (db.prepare(`SELECT COUNT(*) c FROM opportunities WHERE ${where}`).get(...a) as { c: number }).c;
  const page = Math.max(1, f.page ?? 1);
  const order = withScore ? "score DESC, closes_at IS NULL, closes_at ASC, first_seen_at DESC" : "closes_at ASC";
  const rows = db.prepare(`SELECT * FROM opportunities WHERE ${where} ORDER BY ${order} LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`).all(...a) as unknown as OppRow[];
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE)) };
}

export function getOpportunity(id: number, includePrivate = false) {
  const db = getDb();
  const o = db.prepare(`SELECT * FROM opportunities WHERE id=? AND is_test=0${includePrivate ? "" : ` AND ${PUBLIC_ONLY}`}`).get(id) as OppRow | undefined;
  if (!o) return null;
  // Status is re-derived at read time so a passed deadline is never shown as active.
  o.status = o.source_id === "manual" ? manualStatus(o.closes_at) : o.source_id !== "ppra-active-tenders" && o.source_id !== "worldbank" ? (o.status === "active" ? manualStatus(o.closes_at) : o.status) : deriveStatus({ sourceStatus: o.source_status, closesAt: o.closes_at, verification: o.verification as never });
  const changes = db.prepare("SELECT * FROM change_log WHERE opportunity_id=? ORDER BY id DESC LIMIT 20").all(id) as { changed_at: string; field: string; old_value: string | null; new_value: string | null }[];
  const evidence = db.prepare("SELECT * FROM evidence WHERE opportunity_id=? ORDER BY id DESC LIMIT 5").all(id) as { url: string; excerpt: string; fetched_at: string }[];
  return { o, changes, evidence };
}

export function stats(country?: string) {
  const db = getDb();
  const mine = country ? tendersOf(country) : PUBLIC_ONLY;
  const args = country ? [countryName(country)] : [];
  const count = (extra: string) => (db.prepare(`SELECT COUNT(*) c FROM opportunities WHERE is_test=0 AND ${mine}${extra}`).get(...args) as { c: number }).c;
  const last = db.prepare("SELECT * FROM source_runs WHERE (source_id='ppra-active-tenders' OR source_id LIKE 'worldbank-%') AND status IN ('ok','error') ORDER BY id DESC LIMIT 1").get() as { finished_at: string; status: string; declared_total: number | null; error: string | null } | undefined;
  return { active: count(" AND status='active'"), construction: count(" AND status='active' AND module='construction'"), total: count(""), last };
}
export const categories = () => (getDb().prepare("SELECT DISTINCT procurement_category c FROM opportunities WHERE procurement_category IS NOT NULL AND source_id='ppra-active-tenders' ORDER BY 1").all() as { c: string }[]).map((r) => r.c);
export const sourceRuns = () => getDb().prepare("SELECT * FROM source_runs ORDER BY id DESC LIMIT 20").all() as unknown as { id: number; source_id: string; started_at: string; finished_at: string | null; status: string; fetched: number; inserted: number; updated: number; duplicates: number; declared_total: number | null; error: string | null; trigger: string }[];
export const sourceRow = () => getDb().prepare("SELECT * FROM sources WHERE id='ppra-active-tenders'").get() as { id: string; name: string; base_url: string; method: string; paused: number; min_interval_min: number } | undefined;

/** Counts of open public tenders by city and by category, for the browse tiles. */
export function browseCounts(country?: string) {
  const mine = country ? tendersOf(country) : PUBLIC_ONLY;
  const args = country ? [countryName(country)] : [];
  const where = `is_test=0 AND status='active' AND (closes_at IS NULL OR julianday(closes_at) > julianday('now')) AND ${mine}`;
  const rows = getDb().prepare(`SELECT location, procurement_category c FROM opportunities WHERE ${where}`).all(...args) as { location: string | null; c: string | null }[];
  const count = (values: (string | null | undefined)[], max: number) => {
    const by = new Map<string, number>();
    for (const v of values) if (v) by.set(v, (by.get(v) ?? 0) + 1);
    return [...by].sort((a, b) => b[1] - a[1]).slice(0, max).map(([name, n]) => ({ name, n }));
  };
  // PPRA writes "Lahore - Pakistan"; rows that only name a country are left out of the city list
  const city = (l: string | null) => { const [first, rest] = String(l ?? "").split(" - "); return rest && first.trim() ? first.trim().replace(/\b\w/, (x) => x.toUpperCase()) : null; };
  return { cities: count(rows.map((r) => city(r.location)), 8), categories: count(rows.map((r) => r.c), 6) };
}

/** Open public tenders that fit a trade, by words in the title or by procurement category. */
export function matchingTenders(country: string | undefined, words: string[], categories: string[], limit = 8) {
  const tests = [...words.map(() => "title LIKE ?"), ...categories.map(() => "procurement_category=?")];
  if (!tests.length) return { rows: [] as OppRow[], total: 0 };
  const mine = country ? tendersOf(country) : PUBLIC_ONLY;
  const where = `is_test=0 AND status='active' AND (closes_at IS NULL OR julianday(closes_at) > julianday('now')) AND ${mine} AND (${tests.join(" OR ")})`;
  const args = [...(country ? [countryName(country)] : []), ...words.map((w) => `%${w}%`), ...categories];
  const total = (getDb().prepare(`SELECT COUNT(*) c FROM opportunities WHERE ${where}`).get(...args) as { c: number }).c;
  return { total, rows: getDb().prepare(`SELECT * FROM opportunities WHERE ${where} ORDER BY closes_at IS NULL, closes_at LIMIT ${limit}`).all(...args) as unknown as OppRow[] };
}

/** The line of work the owner told Brain about. */
export const myTrade = () => (getDb().prepare("SELECT value FROM app_settings WHERE key='trade'").get() as { value: string } | undefined)?.value ?? "";

/** Public tenders for alerts, the feed and the digest, newest first. */
export function recentTenders({ country, q = "", category = "", since = "", limit = 30 }: { country?: string; q?: string; category?: string; since?: string; limit?: number }) {
  const where = ["is_test=0", "status='active'", "(closes_at IS NULL OR julianday(closes_at) > julianday('now'))", country ? tendersOf(country) : PUBLIC_ONLY];
  const args: string[] = country ? [countryName(country)] : [];
  if (q.trim()) { where.push("(title LIKE ? OR issuer LIKE ? OR location LIKE ?)"); const like = `%${q.trim().slice(0, 80)}%`; args.push(like, like, like); }
  if (category) { where.push("procurement_category=?"); args.push(category.slice(0, 60)); }
  if (since && !Number.isNaN(Date.parse(since))) { where.push("first_seen_at > ?"); args.push(new Date(since).toISOString()); }
  return getDb().prepare(`SELECT * FROM opportunities WHERE ${where.join(" AND ")} ORDER BY first_seen_at DESC, closes_at LIMIT ${Math.min(100, Math.max(1, Math.floor(limit)))}`).all(...args) as unknown as OppRow[];
}

/** How many open public tenders close in the next few days. */
export function closingWithin(days: number, country?: string) {
  const mine = country ? tendersOf(country) : PUBLIC_ONLY;
  const where = `is_test=0 AND status='active' AND julianday(closes_at) > julianday('now') AND julianday(closes_at) <= julianday('now', ?) AND ${mine}`;
  return (getDb().prepare(`SELECT COUNT(*) c FROM opportunities WHERE ${where}`).get(`+${Math.floor(days)} days`, ...(country ? [countryName(country)] : [])) as { c: number }).c;
}

/** Public tenders whose closing date the source changed since `since`. */
export function movedDeadlines(since: string, country?: string) {
  const mine = country ? tendersOf(country) : PUBLIC_ONLY;
  return getDb().prepare(`SELECT o.id, o.title, c.old_value AS was, c.new_value AS now FROM change_log c JOIN opportunities o ON o.id=c.opportunity_id
    WHERE c.field='closes_at' AND c.changed_at > ? AND o.is_test=0 AND o.status='active' AND ${mine} ORDER BY c.id DESC LIMIT 30`).all(...(country ? [since, countryName(country)] : [since])) as unknown as { id: number; title: string; was: string | null; now: string | null }[];
}

/** Open notices of the same kind as this one, those in the same city first. */
export function similarTenders(o: { id: number; procurement_category: string | null; location: string | null }, country?: string, limit = 4) {
  if (!o.procurement_category) return [];
  const rows = listOpportunities({ country, category: o.procurement_category }).rows.filter((x) => x.id !== o.id);
  const city = (o.location ?? "").split(" - ")[0].trim().toLowerCase();
  const near = city ? rows.filter((x) => (x.location ?? "").toLowerCase().includes(city)) : [];
  return [...near, ...rows.filter((x) => !near.includes(x))].slice(0, limit);
}
