import Link from "next/link";
import { cookies } from "next/headers";
import { tradeBySlug, TOOLS } from "@/lib/trades";
import { TOOL_ICONS } from "@/lib/icons";
import { matchingTenders } from "@/lib/queries";
import { getPlace } from "@/lib/place";
import { rank } from "@/lib/fit";
import { videosFor } from "@/lib/social";
import { readPrefs } from "@/lib/prefs";
import { OppCard } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { Watch } from "@/components/Watch";
import { TradePicker, ChangeTrade } from "@/components/TradePicker";
import { DeskNumbers } from "@/components/DeskNumbers";

export const dynamic = "force-dynamic";
export const metadata = { title: "My desk", robots: { index: false } };

export default async function Page() {
  const jar = await cookies();
  const trade = tradeBySlug(jar.get("earnos_trade")?.value ?? "");
  if (!trade) return (<>
    <h1>What do you do?</h1>
    <p className="lede">Pick one. Your desk, your tenders and your videos follow it. You can change it at any time.</p>
    <TradePicker />
  </>);
  const place = await getPlace();
  const best = rank(matchingTenders(place?.country, trade.words, trade.categories, 80).rows, trade, place?.city ?? "").slice(0, 4);
  const videos = await videosFor(trade.slug, true, 4, place?.country, readPrefs((n) => jar.get(n)?.value));
  return (<>
    <div className="row between"><h1>{trade.name}</h1><ChangeTrade /></div>
    <Link href="/daybook" className="open-book"><Icon name="draft" size={22} /><span><strong>Open today&apos;s book</strong><em>Sales, expenses, money owed and what to reorder</em></span><Icon name="forward" /></Link>
    <DeskNumbers />
    <h2>This week</h2>
    <ol className="story">{trade.steps.map((s) => <li key={s}><p>{s}</p></li>)}</ol>
    <h2>Your tools</h2>
    <div className="browse">{trade.tools.map((id) => <Link key={id} href={`/tools/${id}`}><Icon name={TOOL_ICONS[id] ?? "draft"} size={20} /><strong>{TOOLS[id][0]}</strong><span>{TOOLS[id][1]}</span></Link>)}</div>
    {videos.length > 0 && <><div className="section-head"><h2>Worth watching</h2><Link href="/feed">Open your feed</Link></div><Watch videos={videos} /></>}
    {best.length > 0 && <><div className="section-head"><h2>Tenders that fit you</h2><Link href={`/business/${trade.slug}`}>See more</Link></div><div className="tickets">{best.map(({ o }) => <OppCard key={o.id} o={o} href={`/opportunities/${o.id}`} />)}</div></>}
  </>);
}
