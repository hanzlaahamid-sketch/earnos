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
  return (<>
    <p className="meta"><Link href="/business">All kinds of business</Link></p>
    <Banner file={["contractor", "manufacturer", "real-estate", "transport"].includes(trade.slug) ? "blueprints.jpg" : "desk.jpg"} alt="" title={trade.name} sub={`${trade.line}.`} />
    <h2>Open tenders that fit{tenders.total ? ` (${tenders.total})` : ""}</h2>
    {tenders.total === 0 ? <div className="card empty">No open tender matches this today. <Link href="/opportunities">See all of them</Link></div>
      : <div className="tickets">{best.map(({ o, reasons }) => <div key={o.id}><OppCard o={o} href={`/opportunities/${o.id}`} /><p className="meta match">Matches: {reasons.join(", ")}</p></div>)}</div>}
    <p className="meta">Matched by words in the title and by category, so check the notice before assuming it suits you.</p>
    <h2>What to do this week</h2>
    <ol className="story">{trade.steps.map((s) => <li key={s}><p>{s}</p></li>)}</ol>
    <h2>Sums and paperwork</h2>
    <div className="browse">{trade.tools.map((id) => <Link key={id} href={`/tools/${id}`}><Icon name={TOOL_ICONS[id] ?? "draft"} size={28} /><strong>{TOOLS[id][0]}</strong><span>{TOOLS[id][1]}</span></Link>)}</div>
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
  </>);
}
