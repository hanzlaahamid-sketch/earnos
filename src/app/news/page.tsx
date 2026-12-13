import Link from "next/link";
import { news } from "@/lib/news";
import { newsVideos } from "@/lib/social";
import { Watch } from "@/components/Watch";
import { getPlace } from "@/lib/place";

export const dynamic = "force-dynamic";
export const metadata = { title: "Business news", description: "Finance and business headlines from BBC, New York Times, CNBC, Al Jazeera, France 24, DW, NPR and others, updated through the day." };

const ago = (at: number) => { const m = Math.max(1, Math.round((Date.now() - at) / 60_000)); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };

export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const country = (await getPlace())?.country;
  const [world, near, clips] = await Promise.all([news(), country ? news(country) : [], newsVideos()]);
  const from = (await searchParams).from, all = from === "near" ? near : world;
  const sources = [...new Set(world.map((s) => s.source))];
  const shown = from && from !== "near" ? all.filter((s) => s.source === from) : all;
  const [lead, ...rest] = shown;
  return (<>
    <h1>Business news</h1>
    <nav className="tabs" aria-label="Outlet">
      <Link href="/news" aria-current={from ? undefined : "page"}>All</Link>
      {near.length > 0 && <Link href="/news?from=near" aria-current={from === "near" ? "page" : undefined}>Near you</Link>}
      {sources.map((s) => <Link key={s} href={`/news?from=${encodeURIComponent(s)}`} aria-current={from === s ? "page" : undefined}>{s}</Link>)}
    </nav>
    {!lead ? <div className="card empty">The headlines did not load just now. Try again in a minute.</div> : <>
      <a className="lead-story" href={lead.link} target="_blank" rel="noopener noreferrer">
        {/* eslint-disable-next-line @next/next/no-img-element -- the outlet's own picture */}
        {lead.image && <img src={lead.image.replace("/standard/240/", "/standard/976/")} alt="" referrerPolicy="no-referrer" />}
        <div><span>{lead.source} · {ago(lead.at)}</span><strong>{lead.title}</strong>{lead.line && <p>{lead.line}</p>}</div>
      </a>
      <ul className="stories">{rest.map((s) => <li key={s.link}>
        <a href={s.link} target="_blank" rel="noopener noreferrer">
          <div><span>{s.source} · {ago(s.at)}</span><strong>{s.title}</strong>{s.line && <p>{s.line}</p>}</div>
          {/* eslint-disable-next-line @next/next/no-img-element -- the outlet's own picture */}
          {s.image && <img src={s.image} alt="" loading="lazy" referrerPolicy="no-referrer" />}
        </a>
      </li>)}</ul>
    </>}
    {clips.length > 0 && !from && <><h2>Video from the newsrooms</h2><Watch videos={clips} /></>}
    <p className="meta">Headlines and videos belong to their outlets. Stories open on their sites.</p>
  </>);
}
