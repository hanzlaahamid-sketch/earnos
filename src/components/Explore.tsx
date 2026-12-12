import Link from "next/link";
import { listOpportunities, browseCounts } from "@/lib/queries";
import { OppCard } from "./ui";

/** The closing-soon rail and the indexes by city and kind. Every number is counted from real records. */
export function ClosingSoon({ country }: { country?: string }) {
  const rows = listOpportunities({ country }).rows.slice(0, 10);
  if (!rows.length) return null;
  return (<>
    <div className="section-head"><h2>Closing soonest</h2><Link href="/opportunities">All open tenders</Link></div>
    <div className="rail">{rows.map((o) => <OppCard key={o.id} o={o} href={`/opportunities/${o.id}`} />)}</div>
  </>);
}

export function Browse({ country }: { country?: string }) {
  const { cities, categories } = browseCounts(country);
  return (<>
    {cities.length > 0 && <><div className="section-head"><h2>By city</h2></div><ul className="index">{cities.map((c) => <li key={c.name}><Link href={`/opportunities?q=${encodeURIComponent(c.name)}`}><span>{c.name}</span><b>{c.n}</b></Link></li>)}</ul></>}
    {categories.length > 0 && <><div className="section-head"><h2>By kind of work</h2></div><ul className="index">{categories.map((c) => <li key={c.name}><Link href={`/opportunities?category=${encodeURIComponent(c.name)}`}><span>{c.name}</span><b>{c.n}</b></Link></li>)}</ul></>}
  </>);
}

const STEPS = [
  ["Find", "Search by city or kind of work. Each tender keeps a link to the official notice."],
  ["Check", "Read the notice and the documents. The checklist under Tools shows what to look for."],
  ["Plan", "Add the closing date to your calendar and work backwards with the bid planner."],
  ["Bid", "Submit through the organisation that issued it. We never bid for you."],
];
export const Story = () => (<>
  <div className="section-head"><h2>From notice to bid</h2></div>
  <ol className="steps">{STEPS.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
</>);
