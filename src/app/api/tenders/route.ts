import { recentTenders } from "@/lib/queries";
import { getPlace } from "@/lib/place";
import { load } from "@/lib/sync";

export const dynamic = "force-dynamic";

/** Public tenders only, for the alerts page. No account and nothing about the visitor is kept. */
export async function GET(request: Request) {
  await load(30_000);
  const p = new URL(request.url).searchParams;
  const rows = recentTenders({ country: (await getPlace())?.country, q: p.get("q") ?? "", category: p.get("category") ?? "", since: p.get("since") ?? "", limit: 20 });
  return Response.json({ tenders: rows.map((o) => ({ id: o.id, title: o.title, issuer: o.issuer, location: o.location, closes: o.closes_at, seen: o.first_seen_at })) });
}
