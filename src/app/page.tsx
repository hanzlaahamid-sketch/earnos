import Link from "next/link";
import { listOpportunities, stats } from "@/lib/queries";
import { OppCard, fmtUtcAgo } from "@/components/ui";
import { Photo } from "@/components/Photo";
import { Atlas } from "@/components/Atlas";
import { Ticker, ClosingSoon, Browse, Story } from "@/components/Explore";
import { getPlace } from "@/lib/place";
import { getDb } from "@/lib/db";
import { getSite } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function Home() {
  const place = await getPlace(); const country = place?.country;
  const s = stats(country); const site = getSite(getDb());
  const hidden = new Set(site.hidden.split(","));
  const latest = listOpportunities({ module: "construction", status: "active", country }).rows.slice(0, 6);
  return (
    <>
      {/* tells search engines what the site is and how to search it */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "EarnOS", url: "https://earnos-sand.vercel.app/", potentialAction: { "@type": "SearchAction", target: "https://earnos-sand.vercel.app/opportunities?q={search_term_string}", "query-input": "required name=search_term_string" } }) }} />
      {!hidden.has("ticker") && <Ticker country={country} />}
      <Atlas title={site.title || (place ? `Find tenders worth bidding on in ${place.name}` : "Find tenders worth bidding on")} sub={site.subtitle || `${s.active} government tenders${country === "PK" ? " from PPRA and the World Bank" : ""}. Every one links to its official notice.`} />

      {!hidden.has("closing soon") && <ClosingSoon country={country} />}
      {!hidden.has("cities") && <Browse country={country} />}
      {!hidden.has("how it works") && <Story />}
      {!hidden.has("photo") && <div className="parallax">
        <Photo file="hero-site.jpg" alt="Construction site with scaffolding below the Margalla Hills" priority />
      </div>}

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
