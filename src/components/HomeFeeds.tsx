/** What is new today, on the home page: headlines, videos, articles, posts and useful sites. */
import Link from "next/link";
import { cookies } from "next/headers";
import { news } from "@/lib/news";
import { videosFor } from "@/lib/social";
import { readPrefs } from "@/lib/prefs";
import { listPosts } from "@/lib/library";
import { getDb } from "@/lib/db";
import { GUIDES } from "@/lib/guides";
import { SITES } from "@/lib/resources";
import { Watch } from "./Watch";
import { Icon } from "./Icon";

const ago = (at: number) => { const m = Math.max(1, Math.round((Date.now() - at) / 60_000)); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
const Head = ({ title, href, all }: { title: string; href: string; all: string }) => <div className="home-head"><h2>{title}</h2><Link href={href}>{all}<Icon name="forward" size={14} /></Link></div>;

export async function Headlines({ country }: { country: string }) {
  const stories = await news(country, 7);
  if (!stories.length) return null;
  // the big one should have a picture, when any of them has
  const lead = stories.find((s) => s.image) ?? stories[0], rest = stories.filter((s) => s !== lead);
  return (
    <section>
      <Head title="In the news" href="/news" all="All headlines" />
      <div className="home-news">
        <a className="home-lead" href={lead.link} target="_blank" rel="noopener noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element -- the outlet's own picture */}
          {lead.image && <img src={lead.image.replace("/standard/240/", "/standard/976/")} alt="" loading="lazy" referrerPolicy="no-referrer" />}
          <span>{lead.source} · {ago(lead.at)}</span><strong>{lead.title}</strong>{lead.line && <p>{lead.line}</p>}
        </a>
        <ul>{rest.map((s) => <li key={s.link}><a href={s.link} target="_blank" rel="noopener noreferrer"><span>{s.source} · {ago(s.at)}</span><strong>{s.title}</strong></a></li>)}</ul>
      </div>
    </section>
  );
}

export async function Videos({ country }: { country: string }) {
  const jar = await cookies();
  const videos = (await videosFor(jar.get("earnos_trade")?.value ?? "", false, 48, country, readPrefs((n) => jar.get(n)?.value))).filter((v) => !v.short).slice(0, 4);
  if (!videos.length) return null;
  return (
    <section className="home-videos">
      <Head title="Worth watching" href="/feed" all="Open the feed" />
      <Watch videos={videos} />
    </section>
  );
}

export function Reading() {
  const db = getDb();
  const articles: [href: string, title: string, line: string][] = [
    ...listPosts(db, false, "blog").slice(0, 3).map((a): [string, string, string] => [`/blog/${a.id}`, a.title, (a.body ?? "").slice(0, 150)]),
    ...GUIDES.map((g): [string, string, string] => [`/guides/${g.slug}`, g.title, g.description]),
  ].slice(0, 3);
  const posts = listPosts(db, false, "post").slice(0, 3);
  return (<>
    <section>
      <Head title="Articles" href="/guides" all="All guides" />
      <ul className="home-cards">{articles.map(([href, title, line]) => <li key={href}><Link href={href}><strong>{title}</strong><span>{line}</span></Link></li>)}</ul>
    </section>
    {posts.length > 0 && <section>
      <Head title="Posts" href="/library" all="All posts" />
      <ul className="home-cards">{posts.map((p) => <li key={p.id}><Link href="/library"><strong>{p.title}</strong><span>{(p.body ?? "").slice(0, 150)}</span></Link></li>)}</ul>
    </section>}
  </>);
}

export const Websites = () => (
  <section>
    <Head title="Useful websites" href="/resources" all="All free stuff" />
    <div className="home-sites">{SITES.slice(0, 8).map(([group, sites]) => (
      <div key={group}>
        <h3>{group}</h3>
        <ul>{sites.slice(0, 3).map(([name, url, what]) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer"><strong>{name}<Icon name="external" size={12} /></strong><span>{what}</span></a></li>)}</ul>
      </div>))}
    </div>
  </section>
);
