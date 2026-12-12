import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { stats, listOpportunities } from "@/lib/queries";
import { listMoney } from "@/lib/money";
import { workQueue, todayPKT, type WorkItem } from "@/lib/today";
import { followUpsDue } from "@/lib/contacts";
import { listSearches, freshMatches } from "@/lib/saved";
import { STAGES, STAGE_LABEL } from "@/lib/workflow";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/Icon";
import { seenSearch, noteCountry } from "./work-actions";
import { Hero } from "@/components/Hero";
import { Art } from "@/components/Art";
import { getPlace } from "@/lib/place";
import { currencyOf } from "@/lib/geo/place";
import { OppCard, fmtUtcAgo, fmtPKT } from "@/components/ui";
import { MoneyTotals } from "@/components/Money";
import { ToolsQueue } from "@/components/ToolsQueue";
import { tradeBySlug } from "@/lib/trades";
import { matchingTenders, myTrade } from "@/lib/queries";
import { rank } from "@/lib/fit";
export const dynamic = "force-dynamic";

function Items({ items, empty, detail }: { items: WorkItem[]; empty: string; detail: (i: WorkItem) => string }) {
  if (!items.length) return <div className="card meta">{empty}</div>;
  return <div className="grid">{items.map((i) => <Link key={i.id} className="card opp" href={`/earnos/opportunities/${i.id}`}><div className="t">{i.title}</div><div className="meta">{detail(i)}{i.next_action ? ` · ${i.next_action}` : ""}</div></Link>)}</div>;
}

export default async function Page() {
  await requireOwner();
  await noteCountry();
  const place = await getPlace(); const country = place?.country;
  const db = getDb(); const q = workQueue(db); const s = stats(country);
  const searches = listSearches(db);
  const people = followUpsDue(db, todayPKT());
  const stages = STAGES.map((st) => ({ st, n: q.pipeline.filter((i) => i.stage === st).length }));
  const most = Math.max(1, ...stages.map((x) => x.n));
  const trade = tradeBySlug(myTrade());
  const best = trade ? rank(matchingTenders(country, trade.words, trade.categories, 120).rows, trade, place?.city ?? "").slice(0, 5) : [];
  const top = listOpportunities({ status: "active", country }, true, true).rows.slice(0, 5);
  return (<><Hero title="What should I get done?" sub={place ? `${place.name} · prices in ${currencyOf(place.country)}` : "Set your country in Settings"} action="/earnos/brain" placeholder="find logo design jobs from Freelancer" />
    <div className="deck">{([["/earnos/find", "search", "Find leads", "Businesses with phone numbers"], ["/earnos/calls", "phone", "Cold calling", "Script and one-tap result"], ["/earnos/opportunities?type=government_tender", "draft", "Contracts", "Tenders with deadlines"], ["/earnos/opportunities?type=freelance", "globe", "Jobs", "Remote work open to you"]] as const).map(([href, art, title, sub]) => <Link key={href} href={href} className="tall"><strong>{title}</strong><span>{sub}</span><Art name={art} /></Link>)}</div>
    <p className="meta">Tenders last checked: {s.last ? `${s.last.status === "ok" ? "OK" : "FAILED"} ${fmtUtcAgo(s.last.finished_at)}` : "never"} · <Link href="/earnos/sources">Refresh</Link> · <Link href="/earnos/leads">Add leads</Link></p>
    <ToolsQueue />
    {trade && <><h2>Best fits for a {trade.name.toLowerCase()}</h2>{best.length === 0 ? <div className="card meta">No open tender matches today.</div> : <div className="grid">{best.map(({ o, score, reasons }) => <Link key={o.id} className="card opp" href={`/earnos/opportunities/${o.id}`}><div className="t">{o.title}</div><div className="meta">Fit {score} of 100: {reasons.join("; ")}</div></Link>)}</div>}</>}
    {!trade && <p className="meta">Tell Brain what you do (for example “i am a contractor”) and the best fitting tenders show up here.</p>}
    {searches.length > 0 && <><h2><Icon name="bell" size={20} /> Saved searches</h2><div className="grid">{searches.map((x) => <div className="card" key={x.id}>
      <div className="row between"><Link href={`/earnos/opportunities?${new URLSearchParams({ q: x.q, type: x.type })}`}><strong>{x.name}</strong></Link><span className={`badge ${x.fresh ? "b-ok" : ""}`}>{x.fresh} new</span></div>
      {x.fresh > 0 && <><ul className="clean">{freshMatches(db, x.id).map((m) => <li key={m.id}><Link href={`/earnos/opportunities/${m.id}`}>{m.title}</Link></li>)}</ul><ActionForm action={seenSearch.bind(null, x.id)}><button className="ghost">Mark as seen</button></ActionForm></>}
    </div>)}</div></>}
    <h2><Icon name="clock" size={20} /> Follow-ups due</h2><Items items={q.followUps} empty="None due." detail={(i) => `Follow up since ${i.follow_up_on}`} />
    <h2>Tracked deadlines in the next 7 days</h2><Items items={q.deadlines} empty="None." detail={(i) => `Closes ${fmtPKT(i.closes_at)}`} />
    {people.length > 0 && <><h2><Icon name="people" size={20} /> People to follow up</h2><div className="grid">{people.map((p) => <Link key={p.id} className="card opp" href={`/earnos/contacts/${p.id}`}><div className="t">{p.name}</div><div className="meta">Since {p.follow_up_on}</div></Link>)}</div></>}
    <h2><Icon name="draft" size={20} /> Drafts waiting for you</h2>
    {q.drafts.length === 0 ? <div className="card meta">None.</div> : <div className="grid">{q.drafts.map((d) => <Link key={d.id} className="card opp" href={`/earnos/opportunities/${d.opportunity_id}`}><div className="t">{d.subject}</div><div className="meta">{d.status === "approved" ? "Approved — send it, then mark it sent" : "Needs your review"} · {d.title}</div></Link>)}</div>}
    {q.pipeline.length > 0 && <><h2><Icon name="pipeline" size={20} /> Pipeline</h2><div className="card chart">{stages.map(({ st, n }) => <div className="chart-row" key={st}><span>{STAGE_LABEL[st]}</span><div className="bar"><i style={{ width: `${(n / most) * 100}%` }} /></div><strong>{n}</strong></div>)}</div></>}
    <h2><Icon name="money" size={20} /> Money</h2><MoneyTotals entries={listMoney(db)} />
    <h2>Highest-ranked open items</h2><p className="meta">A ranking aid, not a probability of winning.</p>
    {top.length === 0 ? <div className="card empty">No data yet.</div> : <div className="tickets">{top.map((o) => <OppCard key={o.id} o={o} href={`/earnos/opportunities/${o.id}`} score />)}</div>}</>);
}
