import Link from "next/link";
import { listOpportunities, stats } from "@/lib/queries";
import { OppCard, fmtUtcAgo } from "@/components/ui";
import { Photo } from "@/components/Photo";
import { Doodle } from "@/components/Doodle";
import { Hero } from "@/components/Hero";
import { getPlace } from "@/lib/place";
import { getDb } from "@/lib/db";
import { getSite } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function Home() {
  const place = await getPlace(); const country = place?.country;
  const s = stats(country); const site = getSite(getDb());
  const latest = listOpportunities({ module: "construction", status: "active", country }).rows.slice(0, 6);
  return (
    <>
      {process.env.VERCEL && <Doodle />}
      <Hero title={site.title || (place ? `Find work in ${place.name}` : "Find your next piece of work")} sub={site.subtitle || "Government tenders with the original notice one click away, and tools to bid on time."} action="/opportunities" placeholder="Search tenders: road, school, supply…" />

      <Photo file="hero-site.jpg" alt="Construction site with scaffolding below the Margalla Hills" priority />

      <h2>Source status</h2>
      <div className="card">
        {s.total === 0 ? <p className="empty">No data has been collected yet. The first refresh has not been run.</p> : (
          <dl className="kv">
            <dt>Sources</dt><dd>{country === "PK" ? "PPRA (official, Pakistan) and World Bank procurement notices" : "World Bank procurement notices (projects it finances)"}. Coverage is partial.</dd>
            <dt>Open now</dt><dd>{s.active} records ({s.construction} construction-related)</dd>
            <dt>Last successful check</dt><dd>{s.last?.status === "ok" ? fmtUtcAgo(s.last.finished_at) : "No successful check yet"}</dd>
          </dl>
        )}
      </div>

      <h2>Latest construction tenders</h2>
      {latest.length === 0 ? <div className="card empty">Nothing to show yet.</div> : <div className="tickets">{latest.map((o) => <OppCard key={o.id} o={o} href={`/opportunities/${o.id}`} />)}</div>}
      <p><Link href="/opportunities">See all opportunities →</Link></p>
    </>
  );
}
