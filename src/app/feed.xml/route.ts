import { recentTenders } from "@/lib/queries";
import { rss } from "@/lib/feed";
import { load } from "@/lib/sync";

export const dynamic = "force-dynamic";

/** /feed.xml?q=road&category=Works&country=PK */
export async function GET(request: Request) {
  await load(30_000);
  const p = new URL(request.url).searchParams;
  const q = p.get("q") ?? "", category = p.get("category") ?? "", country = /^[A-Za-z]{2}$/.test(p.get("country") ?? "") ? p.get("country")!.toUpperCase() : "PK";
  const rows = recentTenders({ country, q, category, limit: 40 });
  const title = `EarnOS tenders${q ? `: ${q.slice(0, 60)}` : ""}${category ? ` (${category.slice(0, 40)})` : ""}`;
  const body = rss(title, "https://earnos-sand.vercel.app", rows.map((o) => ({ id: o.id, title: o.title, issuer: o.issuer, closes: o.closes_at, seen: o.first_seen_at })));
  return new Response(body, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=900" } });
}
