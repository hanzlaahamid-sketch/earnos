import Link from "next/link";
import { listOpportunities, stats } from "@/lib/queries";
import { OppCard, fmtUtcAgo } from "@/components/ui";
import { Photo } from "@/components/Photo";
import { Doodle } from "@/components/Doodle";
import { Atlas } from "@/components/Atlas";
import { cityFor } from "@/components/Skyline";
import { Ticker, ClosingSoon, Browse, Story } from "@/components/Explore";
import { isOwner } from "@/lib/auth";
import { getPlace } from "@/lib/place";
import { getDb } from "@/lib/db";
import { getSite } from "@/lib/settings";
import { cookies, headers } from "next/headers";
import { UsHome } from "@/components/UsHome";
import { zoneFor } from "@/lib/zone";

export const dynamic = "force-dynamic";

export default async function Home() {
  const place = await getPlace(); const country = place?.country;
  const s = stats(country); const site = getSite(getDb()); const owner = await isOwner();
  const hidden = new Set(site.hidden.split(","));
  if (zoneFor((await headers()).get("x-vercel-ip-country") ?? country, (await cookies()).get("zone")?.value) === "us") return <UsHome owner={owner} title={site.title} subtitle={site.subtitle} />;
  const latest = listOpportunities({ module: "construction", status: "active", country }).rows.slice(0, 6);
  return (
    <>
      {process.env.VERCEL && !hidden.has("doodle") && <Doodle />}
      {!hidden.has("ticker") && <Ticker country={country} />}
      <Atlas city={cityFor(country)} title={site.title || (place ? `Find work in ${place.name}` : "Find your next piece of work")} sub={site.subtitle || "A map of the ways to earn, with the original notice one click away."}
        stops={owner ? [
          { href: "/earnos/opportunities?type=government_tender", title: "Tenders", note: `${s.active} open now`, icon: "draft", shape: "stamp" },
          { href: "/earnos/opportunities?type=freelance", title: "Remote jobs", note: `${listOpportunities({ type: "freelance", country }, false, true).total} open to you`, icon: "globe", shape: "ticket" },
          { href: "/earnos/find", title: "Leads", note: "Businesses to call", icon: "phone", shape: "plate" },
          { href: "/earnos/brain", title: "Brain", note: "Tell it what to do", icon: "chat", shape: "book" },
        ] : [
          { href: "/opportunities", title: "Tenders", note: `${s.active} open now`, icon: "draft", shape: "stamp" },
          { href: "/construction", title: "Construction", note: `${s.construction} open now`, icon: "pipeline", shape: "ticket" },
          { href: "/tools", title: "Bid planner", note: "Work back from the deadline", icon: "clock", shape: "plate" },
          { href: "/blog", title: "Notes", note: "Finding and winning work", icon: "chat", shape: "book" },
        ]} />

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
