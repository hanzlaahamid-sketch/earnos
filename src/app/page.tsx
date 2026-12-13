import { stats } from "@/lib/queries";
import { fmtUtcAgo } from "@/components/ui";
import { Suspense } from "react";
import { Hub } from "@/components/Hub";
import { Quick } from "@/components/Quick";
import { Welcome } from "@/components/Welcome";
import { Fields } from "@/components/Fields";
import { Headlines, Videos, Reading, Websites } from "@/components/HomeFeeds";
import { isOwner, signedInEmail } from "@/lib/auth";
import { Landing } from "@/components/Landing";
import { googleClientId } from "@/lib/google";
import { Atlas } from "@/components/Atlas";
import { ForYou } from "@/components/ForYou";
import { DueSoon } from "@/components/DueSoon";
import { NewSince } from "@/components/NewSince";
import { Browse, Story, ClosingSoon } from "@/components/Explore";
import { getPlace } from "@/lib/place";
import { getDb } from "@/lib/db";
import { cookies } from "next/headers";
import { tradeBySlug } from "@/lib/trades";
import { listPosts } from "@/lib/library";
import { listContacts } from "@/lib/contacts";
import { listMoney, moneyTotals } from "@/lib/money";
import { getSite, getSettings } from "@/lib/settings";
import { profileOf, personId } from "@/lib/inbox";

export const dynamic = "force-dynamic";

export default async function Home() {
  const place = await getPlace(); const country = place?.country;
  const s = stats(country); const site = getSite(getDb());
  const hidden = new Set(site.hidden.split(","));
  const owner = await isOwner();
  const signedIn = owner || !!(await signedInEmail());
  const title = site.title || "Find work worth bidding for, wherever you are";
  const sub = site.subtitle || `${s.active} open government tenders matched to your location. Every one links to its official notice.`;
  // tells search engines what the site is and how to search it
  const about = <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "EarnOS", url: "https://earnos-sand.vercel.app/", potentialAction: { "@type": "SearchAction", target: "https://earnos-sand.vercel.app/opportunities?q={search_term_string}", "query-input": "required name=search_term_string" } }) }} />;
  if (!signedIn) return <>{about}<Landing title={title} sub={sub} clientId={googleClientId()} plain={hidden.has("photo")} /></>;
  // each person's page is their own: their name, and their field first
  const email = await signedInEmail();
  const chosen = owner ? getSettings(getDb()).myName : email ? (await profileOf(personId(email))).name : "";
  const name = /^Member [a-f0-9]{4}$/.test(chosen) ? "" : chosen.split(" ")[0];
  const mine = (await cookies()).get("earnos_trade")?.value;
  const jar = await cookies();
  let hour = 12;
  try { hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: decodeURIComponent(jar.get("tz")?.value ?? "") || "UTC" }).format(new Date())); } catch { /* an unknown time zone: greet as if it were noon */ }
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  // the plain links under the cards say what is behind each
  const d = getDb(), counted = (n: number, one: string) => (n ? `${n} ${one}${n > 1 ? "s" : ""}` : `No ${one}s yet`);
  const facts: Record<string, string> = {
    "/library": counted(listPosts(d, owner, "post").length, "post"), "/blog": counted(listPosts(d, owner, "blog").length, "article"),
    ...(owner ? { "/earnos/contacts": counted(listContacts(d).length, "contact"), "/earnos/money": moneyTotals(listMoney(d)).map((m) => `${m.currency} ${m.received.toLocaleString("en")} received`).join(", ") || "Nothing recorded yet" } : {}),
  };
  return (
    <>
      {about}
      <Atlas title={name ? `${greeting}, ${name}` : greeting} sub={`What can I help you with today? ${s.active} open government tenders match your location.`} owner={owner} />
      {!mine && <Welcome name={name} />}
      <Quick country={country ?? ""} open={s.active} trade={tradeBySlug((await cookies()).get("earnos_trade")?.value ?? "")?.name} />

      <DueSoon />
      <ForYou country={country} />
      <NewSince />
      <Fields country={country} mine={mine} />
      <Hub owner={owner} open={s.active} facts={facts} />
      {!hidden.has("how it works") && <Story />}
      <Suspense fallback={<p className="meta">Loading the headlines…</p>}><Headlines /></Suspense>
      <Suspense fallback={<p className="meta">Loading videos…</p>}><Videos country={country ?? ""} /></Suspense>
      {!hidden.has("closing soon") && <ClosingSoon country={country} />}
      <Reading />
      <Websites />
      {!hidden.has("cities") && <details className="fold"><summary>Where the work is, by city and kind</summary><Browse country={country} /></details>}

      <p className="meta live" style={{ marginTop: 40 }}>{s.last?.status === "ok" ? `Checked against the official sources ${fmtUtcAgo(s.last.finished_at)}.` : "Sources not checked yet."} Coverage is partial.</p>
    </>
  );
}
