import Link from "next/link";
import { cookies } from "next/headers";
import { tradeBySlug } from "@/lib/trades";
import { videosFor, DISCUSSIONS } from "@/lib/social";
import { getPlace } from "@/lib/place";
import { Clip } from "@/components/Clip";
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
  const videos = await videosFor(trade.slug, !all, 24, (await getPlace())?.country);
  return (<>
    <div className="row between"><h1>For a {trade.name.toLowerCase()}</h1><ChangeTrade /></div>
    <nav className="tabs" aria-label="Kind of video">
      <Link href="/feed" aria-current={all ? undefined : "page"}>Shorts</Link>
      <Link href="/feed?show=all" aria-current={all ? "page" : undefined}>All videos</Link>
    </nav>
    {videos.length === 0 ? <div className="card empty">The videos did not load just now. Try again in a minute.</div> : <div className="clips">{videos.map((v) => <Clip key={v.id} v={v} />)}</div>}
    <h2>Talk with others</h2>
    <p className="row">{(DISCUSSIONS[trade.slug] ?? ["smallbusiness"]).map((r) => <a key={r} className="btn ghost" href={`https://www.reddit.com/r/${r}/`} target="_blank" rel="noopener noreferrer">r/{r} on Reddit <Icon name="external" size={14} /></a>)}</p>
    <p className="meta">Videos belong to their makers and play in YouTube&apos;s player. Ask us to remove a channel on the About page.</p>
  </>);
}
