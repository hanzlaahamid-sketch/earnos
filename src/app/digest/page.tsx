import Link from "next/link";
import { recentTenders, movedDeadlines } from "@/lib/queries";
import { getPlace } from "@/lib/place";
import { fmtPKT } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "This week's tenders" };

export default async function Page() {
  const since = new Date(new Date().getTime() - 7 * 86_400_000).toISOString();
  const country = (await getPlace())?.country;
  const rows = recentTenders({ country, since, limit: 100 });
  const moved = movedDeadlines(since, country);
  const groups = new Map<string, typeof rows>();
  for (const o of rows) groups.set(o.procurement_category ?? "Other", [...(groups.get(o.procurement_category ?? "Other") ?? []), o]);
  return (<>
    <h1>This week&apos;s tenders</h1>
    <p className="lede">Open notices first collected in the last 7 days{rows.length === 100 ? ", newest 100" : ""}. {rows.length} in all.</p>
    <p className="no-print"><PrintButton /></p>
    {rows.length === 0 && <div className="card empty">Nothing new this week. <Link href="/opportunities">See all open tenders</Link></div>}
    {moved.length > 0 && <section><h2>Closing dates that moved</h2><table className="tool-table"><tbody>{moved.map((m) => <tr key={m.id + String(m.now)}><td><Link href={`/opportunities/${m.id}`}>{m.title}</Link></td><td>{m.was ? fmtPKT(m.was) : "No date"} → {m.now ? fmtPKT(m.now) : "No date"}</td></tr>)}</tbody></table></section>}
    {[...groups].map(([kind, list]) => (
      <section key={kind}>
        <h2>{kind} ({list.length})</h2>
        <table className="tool-table"><tbody>{list.map((o) => <tr key={o.id}><td><Link href={`/opportunities/${o.id}`}>{o.title}</Link><div className="meta">{o.issuer}</div></td><td>{o.closes_at ? fmtPKT(o.closes_at) : "No closing date"}</td></tr>)}</tbody></table>
      </section>))}
  </>);
}
