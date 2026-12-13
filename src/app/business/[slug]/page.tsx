import Link from "next/link";
import { notFound } from "next/navigation";
import { tradeBySlug, TOOLS } from "@/lib/trades";
import { matchingTenders } from "@/lib/queries";
import { getPlace } from "@/lib/place";
import { isOwner } from "@/lib/auth";
import { OppCard } from "@/components/ui";
import { Banner } from "@/components/Banner";
import { Icon } from "@/components/Icon";
import { TOOL_ICONS } from "@/lib/icons";
import { CopyText } from "@/components/CopyText";
import { ToolsQueue } from "@/components/ToolsQueue";
import { rank } from "@/lib/fit";
import { cookies } from "next/headers";
import { DESKS } from "@/lib/desks";
import { fieldOf } from "@/lib/fields";
import { videosFor } from "@/lib/social";
import { readPrefs } from "@/lib/prefs";
import { Tracker } from "@/components/Tracker";
import { DayBook } from "@/components/DayBook";
import { Watch } from "@/components/Watch";
import { MyWork } from "@/components/TradePicker";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return { title: tradeBySlug((await params).slug)?.name ?? "Your business" };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const trade = tradeBySlug((await params).slug);
  if (!trade) notFound();
  const place = await getPlace();
  const tenders = matchingTenders(place?.country, trade.words, trade.categories, 120);
  const best = rank(tenders.rows, trade, place?.city ?? "").slice(0, 8);
  const owner = await isOwner();
  const desk = DESKS[trade.slug];
  const jar = await cookies();
  const videos = await videosFor(trade.slug, true, 4, place?.country, readPrefs((n) => jar.get(n)?.value));
  const mine = jar.get("earnos_trade")?.value === trade.slug;
  return (<>
    <p className="meta"><Link href="/business">All fields</Link>{fieldOf(trade.slug) && <> / <Link href={`/business/field/${fieldOf(trade.slug)!.slug}`}>{fieldOf(trade.slug)!.name}</Link></>}</p>
    <Banner file={["contractor", "manufacturer", "real-estate", "transport"].includes(trade.slug) ? "blueprints.jpg" : "desk.jpg"} alt="" title={trade.name} sub={`${trade.line}.`} />
    <nav className="jump" aria-label="On this page">
      <a href="#track">{desk.track.title}</a><a href="#book">Day book</a><a href="#tools">Tools</a><a href="#tenders">Tenders</a><a href="#watch">Videos</a>
      <MyWork slug={trade.slug} mine={mine} />
    </nav>
    <ul className="daily">{desk.daily.map((line) => <li key={line}><Icon name="check" size={16} />{line}</li>)}</ul>
    <div id="track"><Tracker slug={trade.slug} track={desk.track} /></div>
    <h2 id="book">Day book</h2>
    <DayBook words={desk.words} goods={desk.goods} />
    <h2 id="tools">Sums and paperwork</h2>
    <div className="browse">{trade.tools.map((id) => <Link key={id} href={`/tools/${id}`}><Icon name={TOOL_ICONS[id] ?? "draft"} size={20} /><strong>{TOOLS[id][0]}</strong><span>{TOOLS[id][1]}</span></Link>)}</div>
    <ToolsQueue />
    <h2>A message to send</h2>
    <CopyText text={trade.message} />
    {owner && (<>
      <h2>Find your next customer</h2>
      <p className="row">
        <Link className="btn" href="/earnos/find">Find businesses to call</Link>
        {trade.jobs && <Link href={`/earnos/opportunities?type=freelance&q=${encodeURIComponent(trade.jobs)}`}>Remote jobs: {trade.jobs}</Link>}
      </p>
    </>)}
    <h2 id="tenders">Open tenders that fit{tenders.total ? ` (${tenders.total})` : ""}</h2>
    {tenders.total === 0 ? <div className="card empty">No open tender matches this today. <Link href="/opportunities">See all of them</Link></div>
      : <div className="tickets">{best.slice(0, 5).map(({ o }) => <OppCard key={o.id} o={o} href={`/opportunities/${o.id}`} />)}</div>}
    <p className="meta">Matched by words in the title and by category, so check the notice before assuming it suits you.</p>
    {videos.length > 0 && <><div className="section-head"><h2 id="watch">Worth watching</h2><Link href="/feed">Open your feed</Link></div><Watch videos={videos} /></>}
  </>);
}
