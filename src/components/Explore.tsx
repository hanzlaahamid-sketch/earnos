import Link from "next/link";
import { listOpportunities, browseCounts } from "@/lib/queries";
import { OppCard } from "./ui";

/** The closing-soon rail and the browse tiles. Every number is counted from real records. */
export function ClosingSoon({ country }: { country?: string }) {
  const rows = listOpportunities({ country }).rows.slice(0, 6);
  if (!rows.length) return null;
  return (<>
    <div className="section-head"><h2>Closing soonest</h2><Link href="/opportunities">View all</Link></div>
    <div className="tickets">{rows.map((o) => <OppCard key={o.id} o={o} href={`/opportunities/${o.id}`} />)}</div>
  </>);
}

function Bars({ title, rows, param }: { title: string; rows: { name: string; n: number }[]; param: string }) {
  const most = Math.max(...rows.map((r) => r.n));
  return (
    <section className="panel">
      <h2>{title}</h2>
      <ul className="bars">{rows.map((r) => <li key={r.name}><Link href={`/opportunities?${param}=${encodeURIComponent(r.name)}`}><span>{r.name}</span><i><u style={{ width: `${Math.max(3, (r.n / most) * 100)}%` }} /></i><b>{r.n}</b></Link></li>)}</ul>
    </section>
  );
}

export function Browse({ country }: { country?: string }) {
  const { cities, categories } = browseCounts(country);
  return (
    <div className="split">
      {cities.length > 0 && <Bars title="Where the work is" rows={cities} param="q" />}
      {categories.length > 0 && <Bars title="What is being bought" rows={categories} param="category" />}
    </div>
  );
}

const STEPS = [
  ["Find", "Search by city or kind of work. Each tender keeps a link to the official notice."],
  ["Check", "Read the notice and the documents. The checklist under Tools shows what to look for."],
  ["Plan", "Add the closing date to your calendar and work backwards with the bid planner."],
  ["Bid", "Submit through the organisation that issued it. We never bid for you."],
];
export const Story = () => (<>
  <div className="section-head"><h2>From notice to bid</h2></div>
  <ol className="story">{STEPS.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
</>);
