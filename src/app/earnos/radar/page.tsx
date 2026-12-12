import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { demand, latestNews, openIdeas } from "@/lib/radar";
import { sourceHealth } from "@/lib/health";
import { fmtUtcAgo } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { checkMarket, ideaDone } from "../work-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Market radar" };

export default async function Page() {
  await requireOwner();
  const db = getDb(), m = demand(db), news = latestNews(db), ideas = openIdeas(db);
  const health = sourceHealth(db);
  const woke = Number((db.prepare("SELECT value FROM app_settings WHERE key='cron'").get() as { value: string } | undefined)?.value ?? 0);
  const words = (list: { word: string; n: number }[]) => (list.length ? list.map((w) => `${w.word} (${w.n})`).join(", ") : "Not enough listings yet");
  return (<>
    <h1>Market radar</h1>
    <p className="lede">What is being asked for, checked about every hour. Suggestions wait here for you; nothing changes the website by itself.</p>
    <ActionForm action={checkMarket}><button>Check now</button></ActionForm>
    <h2>Demand</h2>
    <dl className="kv">
      <dt>Open tenders</dt><dd>{m.tenders} ({m.newTenders} new this week)</dd>
      <dt>Tender words</dt><dd>{words(m.tenderWords)}</dd>
      <dt>Open remote jobs</dt><dd>{m.jobs} ({m.newJobs} new this week)</dd>
      <dt>Job words</dt><dd>{words(m.jobWords)}</dd>
    </dl>
    <h2>Are the sources working?</h2>
    <p className="meta">{woke ? `Last automatic round: ${fmtUtcAgo(new Date(woke).toISOString())}.` : "No automatic round has run on this copy yet."}</p>
    <dl className="kv">{health.map((h) => <div className="pair" key={h.source}><dt>{h.source}</dt><dd>{h.failing ? `Failing: ${h.error ?? "unknown"}` : h.stale ? "Not checked for over a day" : "Working"}{h.lastOk ? ` · last good ${fmtUtcAgo(h.lastOk)}` : ""}</dd></div>)}</dl>
    <h2>Suggestions</h2>
    {ideas.length === 0 ? <div className="card empty">None waiting.</div> : <div className="grid">{ideas.map((i) => (
      <div className="card row between" key={i.id}>
        <div>{i.text}<div className="meta">{i.origin === "ai" ? "Suggested by the AI from this week's headlines: check before acting" : "Something you asked that Brain could not do"} · {i.at.slice(0, 10)}</div></div>
        <ActionForm action={ideaDone.bind(null, i.id)}><button className="ghost">Done</button></ActionForm>
      </div>))}</div>}
    <h2>In the news this week</h2>
    {news.length === 0 ? <div className="card empty">No headlines yet. Press Check now.</div> : <ul className="clean">{news.map((n) => (
      <li key={n.url}><a href={n.url} target="_blank" rel="noopener noreferrer">{n.title}</a> <span className="meta">{n.source}{n.published ? ` · ${n.published.slice(0, 10)}` : ""}</span></li>))}</ul>}
    <p className="meta">Headlines link to their publishers through Google News. <Link href="/market">The public demand page</Link> shows tender counts only.</p>
  </>);
}
