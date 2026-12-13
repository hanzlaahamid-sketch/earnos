import { stats } from "@/lib/queries";
import { fmtUtcAgo } from "@/components/ui";
import { Suspense } from "react";
import { Hub } from "@/components/Hub";
import { Headlines, Videos, Reading, Websites } from "@/components/HomeFeeds";
import { isOwner, signedInEmail } from "@/lib/auth";
import { Landing } from "@/components/Landing";
import { googleClientId } from "@/lib/google";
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
  const owner = await isOwner();
  const signedIn = owner || !!(await signedInEmail());
  const title = site.title || (place ? `Find tenders worth bidding on in ${place.name}` : "Find tenders worth bidding on");
  const sub = site.subtitle || `${s.active} government tenders${country === "PK" ? " from PPRA and the World Bank" : ""}. Every one links to its official notice.`;
  // tells search engines what the site is and how to search it
  const about = <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "EarnOS", url: "https://earnos-sand.vercel.app/", potentialAction: { "@type": "SearchAction", target: "https://earnos-sand.vercel.app/opportunities?q={search_term_string}", "query-input": "required name=search_term_string" } }) }} />;
  if (!signedIn) return <>{about}<Landing title={title} sub={sub} clientId={googleClientId()} plain={hidden.has("photo")} /></>;
  return (
    <>
      {about}
      <Atlas title={title} sub={sub} />

      <DueSoon />
      <ForYou country={country} />
      <NewSince />
      <Hub owner={owner} open={s.active} />
      <Suspense fallback={<p className="meta">Loading the headlines…</p>}><Headlines country={country ?? ""} /></Suspense>
      <Suspense fallback={<p className="meta">Loading videos…</p>}><Videos country={country ?? ""} /></Suspense>
      {!hidden.has("closing soon") && <ClosingSoon country={country} />}
      <Reading />
      <Websites />
      {!hidden.has("cities") && <Browse country={country} />}
      {!hidden.has("how it works") && <Story />}

      <p className="meta live" style={{ marginTop: 40 }}>{s.last?.status === "ok" ? `Checked against the official sources ${fmtUtcAgo(s.last.finished_at)}.` : "Sources not checked yet."} Coverage is partial.</p>
    </>
  );
}
