import { stats } from "@/lib/queries";
import { fmtUtcAgo } from "@/components/ui";
import { Photo } from "@/components/Photo";
import { Atlas } from "@/components/Atlas";
import { ForYou } from "@/components/ForYou";
import { DueSoon } from "@/components/DueSoon";
import { NewSince } from "@/components/NewSince";
import { ClosingSoon, Browse, Story } from "@/components/Explore";
import { getPlace } from "@/lib/place";
import { getDb } from "@/lib/db";
import { getSite } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function Home() {
  const place = await getPlace(); const country = place?.country;
  const s = stats(country); const site = getSite(getDb());
  const hidden = new Set(site.hidden.split(","));
  return (
    <>
      {/* tells search engines what the site is and how to search it */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "EarnOS", url: "https://earnos-sand.vercel.app/", potentialAction: { "@type": "SearchAction", target: "https://earnos-sand.vercel.app/opportunities?q={search_term_string}", "query-input": "required name=search_term_string" } }) }} />
      <Atlas title={site.title || (place ? `Find tenders worth bidding on in ${place.name}` : "Find tenders worth bidding on")} sub={site.subtitle || `${s.active} government tenders${country === "PK" ? " from PPRA and the World Bank" : ""}. Every one links to its official notice.`} />

      <DueSoon />
      <ForYou country={country} />
      <NewSince />
      {!hidden.has("closing soon") && <ClosingSoon country={country} />}
      {!hidden.has("cities") && <Browse country={country} />}
      {!hidden.has("how it works") && <Story />}
      {!hidden.has("photo") && <div className="parallax">
        <Photo file="hero-site.jpg" alt="Construction site with scaffolding below the Margalla Hills" priority />
      </div>}

      <p className="meta" style={{ marginTop: 40 }}>{s.last?.status === "ok" ? `Checked against the official sources ${fmtUtcAgo(s.last.finished_at)}.` : "Sources not checked yet."} Coverage is partial.</p>
    </>
  );
}
