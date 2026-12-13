import Link from "next/link";
import { findStory } from "@/lib/news";
import { NewsWall } from "@/components/NewsWall";
import { NewsCard, bigger, ago } from "@/components/NewsCard";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const found = await findStory((await params).id);
  // another publisher's words: readable here, not for search engines to list as ours
  return { title: found?.story.title ?? "News", robots: { index: false, follow: true } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const found = await findStory((await params).id);
  if (!found) return (<div className="newsroom"><NewsWall /><div className="n-story"><h1>This story has moved on</h1><p>The outlet no longer lists it. <Link href="/news">See the latest headlines</Link>.</p></div></div>);
  const { story: s, related } = found;
  return (<div className="newsroom">
    <NewsWall />
    <p className="meta"><Link href="/news"><Icon name="back" size={14} /> All news</Link></p>
    <article className="n-story">
      <p className="n-credit">From <b>{s.source}</b> <span>{new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(new Date(s.at))} UTC · {ago(s.at)}</span></p>
      <h1>{s.title}</h1>
      {/* eslint-disable-next-line @next/next/no-img-element -- the outlet's own picture */}
      {s.image && <figure><img src={bigger(s.image)} alt="" referrerPolicy="no-referrer" /><figcaption>Picture: {s.source}</figcaption></figure>}
      {s.line ? <p className="n-summary">{s.line}</p> : <p className="n-summary">{s.source} published this headline without a summary.</p>}
      <div className="n-full">
        <p>This is the headline and summary {s.source} shares. The full report is theirs and is on their site.</p>
        <a className="btn" href={s.link} target="_blank" rel="noopener noreferrer">Full report at {s.source} <Icon name="external" size={14} /></a>
      </div>
    </article>
    {related.length > 0 && <><h2 className="n-head">On the same story</h2><div className="n-grid">{related.map((r) => <NewsCard key={r.link} s={r} />)}</div></>}
  </div>);
}
