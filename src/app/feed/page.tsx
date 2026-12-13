import Link from "next/link";
import { cookies } from "next/headers";
import { tradeBySlug } from "@/lib/trades";
import { videosFor, channelsFor, DISCUSSIONS } from "@/lib/social";
import { readPrefs } from "@/lib/prefs";
import { listPosts } from "@/lib/library";
import { getDb } from "@/lib/db";
import { isOwner } from "@/lib/auth";
import { getPlace } from "@/lib/place";
import { Watch } from "@/components/Watch";
import { Channels } from "@/components/Channels";
import { Icon } from "@/components/Icon";
import { TradePicker, ChangeTrade } from "@/components/TradePicker";

export const dynamic = "force-dynamic";
export const metadata = { title: "Feed", description: "Short business videos chosen for your line of work." };

export default async function Page({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const trade = tradeBySlug((await cookies()).get("earnos_trade")?.value ?? "");
  if (!trade) return (<>
    <h1>Your feed</h1>
    <p className="lede">Only business videos, chosen for your work. Pick what you do.</p>
    <TradePicker />
  </>);
  const all = (await searchParams).show === "all";
  const jar = await cookies(), prefs = readPrefs((n) => jar.get(n)?.value);
  const country = (await getPlace())?.country ?? "";
  const videos = await videosFor(trade.slug, !all, 24, country, prefs);
  // the owner's own uploads head the feed
  const own = listPosts(getDb(), false, "post").filter((p) => p.video && !p.video.startsWith("https://")).slice(0, 3);
  const owner = await isOwner();
  return (<>
    <div className="row between"><h1>For a {trade.name.toLowerCase()}</h1><ChangeTrade /></div>
    <nav className="tabs" aria-label="Kind of video">
      <Link href="/feed" aria-current={all ? undefined : "page"}>Quick watch</Link>
      <Link href="/feed?show=all" aria-current={all ? "page" : undefined}>All videos</Link>
      {owner && <Link href="/library" className="upload"><Icon name="plus" size={14} />Upload a video</Link>}
    </nav>
    <Channels channels={channelsFor(trade.slug, country, prefs)} hidden={prefs.hidden} added={prefs.added.map((a) => a.id)} />
    {own.length > 0 && <div className="clips own">{own.map((p) => <figure className="clip short" key={p.id}><div className="screen"><video src={p.video!} controls preload="metadata" playsInline /></div><figcaption><strong>{p.title}</strong><span>EarnOS</span></figcaption></figure>)}</div>}
    {videos.length === 0 ? <div className="card empty">The videos did not load just now. Try again in a minute.</div> : <Watch videos={videos} />}
    <h2>Talk with others</h2>
    <p className="row">{(DISCUSSIONS[trade.slug] ?? ["smallbusiness"]).map((r) => <a key={r} className="btn ghost" href={`https://www.reddit.com/r/${r}/`} target="_blank" rel="noopener noreferrer">r/{r} on Reddit <Icon name="external" size={14} /></a>)}</p>
    <p className="meta">Videos belong to their makers and play in YouTube&apos;s player. Ask us to remove a channel on the About page.</p>
  </>);
}
