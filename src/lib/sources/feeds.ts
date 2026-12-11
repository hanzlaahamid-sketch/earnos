/** Remote-work feeds that publish an API for reuse. Terms: credit the source, link to its listing, fetch at most 4 times a day. */
export interface FeedItem { externalId: string; url: string; title: string; organization: string | null; location: string | null; category: string | null; jobType: string | null; salary: string | null; publishedAt: string | null; closesAt: string | null }
export interface Feed { id: "remotive" | "jobicy"; name: string; site: string; url: string; terms: string; parse: (json: string) => FeedItem[] }

const text = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).replace(/&amp;/g, "&").replace(/&#8211;|&ndash;/g, "–").replace(/&#8217;|&#039;/g, "'").replace(/\s+/g, " ").trim().slice(0, 300) : "") || null;
const iso = (v: unknown) => { const s = text(v); if (!s) return null; const t = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(s) ? s : `${s}Z`); return Number.isNaN(t.getTime()) ? null : t.toISOString(); };
const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => text(x)).filter(Boolean).join(", ") || null : text(v));
const jobs = (json: string) => {
  const j = JSON.parse(json) as { jobs?: unknown };
  if (!Array.isArray(j.jobs)) throw new Error("The feed format has changed (no job list)");
  return j.jobs as Record<string, unknown>[];
};
/** Only links back to the feed's own site are kept; they are shown as clickable links. */
const own = (raw: unknown, host: string) => { try { const u = new URL(String(raw)); return u.protocol === "https:" && (u.hostname === host || u.hostname === `www.${host}`) ? u.toString() : null; } catch { return null; } };
type Raw = Omit<FeedItem, "url" | "title"> & { url: string | null; title: string | null };
const keep = (x: Raw): x is Raw & FeedItem => !!x.url && !!x.title && !!x.externalId;

export const FEEDS: Feed[] = [
  {
    id: "remotive", name: "Remotive", site: "https://remotive.com", url: "https://remotive.com/api/remote-jobs?limit=100",
    terms: "Public API: link back to the Remotive listing and name Remotive; listings are delayed 24 hours.",
    parse: (json) => jobs(json).map((j): Raw => ({ externalId: String(j.id ?? ""), url: own(j.url, "remotive.com"), title: text(j.title), organization: text(j.company_name), location: text(j.candidate_required_location), category: text(j.category), jobType: text(j.job_type)?.replace(/_/g, " ") ?? null, salary: text(j.salary), publishedAt: iso(j.publication_date), closesAt: null })).filter(keep),
  },
  {
    id: "jobicy", name: "Jobicy", site: "https://jobicy.com", url: "https://jobicy.com/api/v2/remote-jobs?count=50",
    terms: "Public API: credit Jobicy and link to the original job URL.",
    parse: (json) => jobs(json).map((j): Raw => ({ externalId: String(j.id ?? ""), url: own(j.url, "jobicy.com"), title: text(j.jobTitle), organization: text(j.companyName), location: text(j.jobGeo), category: list(j.jobIndustry), jobType: list(j.jobType), salary: j.salaryMin ? `${j.salaryCurrency ?? ""} ${j.salaryMin}–${j.salaryMax} ${j.salaryPeriod ?? ""}`.trim() : null, publishedAt: iso(j.pubDate), closesAt: iso(j.expiryDate) })).filter(keep),
  },
];

/** Any keyword (comma separated) found in the title, category or job type. No keywords keeps everything. */
export function matchesKeywords(i: Pick<FeedItem, "title" | "category" | "jobType">, keywords: string) {
  const words = keywords.toLowerCase().split(",").map((w) => w.trim()).filter(Boolean);
  const hay = `${i.title} ${i.category ?? ""} ${i.jobType ?? ""}`.toLowerCase();
  return words.length === 0 || words.some((w) => hay.includes(w));
}
