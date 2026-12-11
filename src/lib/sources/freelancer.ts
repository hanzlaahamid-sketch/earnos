import type { FeedItem } from "./feeds.ts";

/** Freelancer.com's public project search. Read only when the owner asks; every job links back to Freelancer. */
export const freelancerUrl = (query: string) => `https://www.freelancer.com/api/projects/0.1/projects/active/?${new URLSearchParams({ query: query.split(/\s+/)[0], limit: "50", compact: "true", job_details: "true" })}`;

/** Freelancer's own search is loose, so a job is kept only if it mentions every word asked for. */
export function parseFreelancer(json: string, query = ""): FeedItem[] {
  const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  const list = (JSON.parse(json) as { result?: { projects?: unknown } }).result?.projects;
  if (!Array.isArray(list)) throw new Error("Freelancer's answer format has changed");
  return (list as Record<string, unknown>[]).flatMap((p) => {
    const path = String(p.seo_url ?? ""), title = String(p.title ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
    if (!p.id || !title || !/^[\w./-]+$/.test(path) || path.includes("..")) return [];
    const skills = Array.isArray(p.jobs) ? (p.jobs as { name?: unknown }[]).map((j) => String(j.name ?? "")).join(" ") : "";
    const hay = `${title} ${path} ${String(p.preview_description ?? "")} ${skills}`.toLowerCase();
    if (!words.every((w) => hay.includes(w))) return [];
    const budget = p.budget as { minimum?: number; maximum?: number } | undefined;
    const code = (p.currency as { code?: string } | undefined)?.code ?? "";
    const start = Number(p.submitdate) * 1000, days = Number(p.bidperiod);
    return [{
      externalId: String(p.id), url: `https://www.freelancer.com/projects/${path}`, title, organization: null, location: "Worldwide", category: null,
      jobType: p.type === "hourly" ? "hourly project" : "fixed price project",
      salary: budget?.minimum ? `${code} ${budget.minimum}–${budget.maximum ?? budget.minimum}${p.type === "hourly" ? " / hour" : ""}` : null,
      publishedAt: start ? new Date(start).toISOString() : null,
      closesAt: start && days ? new Date(start + days * 86_400_000).toISOString() : null,
    }];
  });
}
