import Link from "next/link";
import { news, TOPICS, inTopic } from "@/lib/news";
import { newsVideos } from "@/lib/social";
import { Watch } from "@/components/Watch";
import { NewsWall } from "@/components/NewsWall";
import { NewsCard, storyHref, ago } from "@/components/NewsCard";
import { getPlace } from "@/lib/place";

export const dynamic = "force-dynamic";
export const metadata = { title: "Business news", description: "Finance and business headlines from BBC, New York Times, CNBC, Al Jazeera, France 24, DW, NPR and others, updated through the day." };

export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string; topic?: string }> }) {
  const country = (await getPlace())?.country;
  const [world, near, clips] = await Promise.all([news(), country ? news(country) : [], newsVideos()]);
  const { from, topic } = await searchParams;
  const all = from === "near" ? near : world;
  const shown = all.filter((s) => (!from || from === "near" || s.source === from) && (!topic || inTopic(s, topic)));
  const sources = [...new Set(world.map((s) => s.source))];
  // the biggest slot goes to a story with a picture
  const lead = shown.find((s) => s.image) ?? shown[0];
  const rest = shown.filter((s) => s !== lead), side = rest.slice(0, 4), grid = rest.slice(4, 13), more = rest.slice(13);
  const tab = (href: string, label: string, on: boolean) => <Link key={href} href={href} aria-current={on ? "page" : undefined}>{label}</Link>;
  return (<div className="newsroom">
    <NewsWall />
    <header className="masthead">
      <h1>The News</h1>
      <p>{new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}. Business and the economy, from the outlets that report it.</p>
    </header>
    <nav className="news-nav" aria-label="Topic">
      {tab("/news", "Everything", !from && !topic)}
      {TOPICS.map(([key, name]) => tab(`/news?topic=${key}`, name, topic === key))}
      {near.length > 0 && tab("/news?from=near", "Near you", from === "near")}
    </nav>
    <nav className="news-nav outlets" aria-label="Outlet">{sources.map((s) => tab(`/news?from=${encodeURIComponent(s)}`, s, from === s))}</nav>

    {!lead ? <div className="card empty">No headlines here just now. <Link href="/news">See everything</Link></div> : <>
      <div className="n-top">
        <NewsCard s={lead} size="lead" />
        <div className="n-rail">{side.map((s) => <NewsCard key={s.link} s={s} size="side" />)}</div>
      </div>
      {grid.length > 0 && <div className="n-grid">{grid.map((s) => <NewsCard key={s.link} s={s} />)}</div>}
      {more.length > 0 && <><h2 className="n-head">More headlines</h2>
        <ol className="n-list">{more.map((s) => <li key={s.link}><Link href={storyHref(s)}><span><b>{s.source}</b> {ago(s.at)}</span>{s.title}</Link></li>)}</ol></>}
    </>}

    {!from && !topic && <>
      <h2 className="n-head">Desk by desk</h2>
      <div className="n-desks">{sources.map((source) => (
        <section key={source}><h3><Link href={`/news?from=${encodeURIComponent(source)}`}>{source}</Link></h3>
          <ul>{world.filter((s) => s.source === source).slice(0, 4).map((s) => <li key={s.link}><Link href={storyHref(s)}>{s.title}</Link></li>)}</ul></section>))}
      </div>
      {clips.length > 0 && <><h2 className="n-head">Watch the newsrooms</h2><Watch videos={clips} /></>}
    </>}
    <p className="meta">Headlines, summaries, pictures and videos belong to the outlet named on each one.</p>
  </div>);
}
