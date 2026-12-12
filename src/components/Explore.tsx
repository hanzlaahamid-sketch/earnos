import Link from "next/link";
import { listOpportunities, browseCounts } from "@/lib/queries";
import { OppCard } from "./ui";

/** The closing-soon rail and the browse tiles. Every number is counted from real records. */
export function ClosingSoon({ country }: { country?: string }) {
  const rows = listOpportunities({ country }).rows.slice(0, 10);
  if (!rows.length) return null;
  return (<>
    <div className="section-head"><h2>Closing soonest</h2><span className="meta">Swipe or scroll sideways</span></div>
    <div className="rail">{rows.map((o) => <OppCard key={o.id} o={o} href={`/opportunities/${o.id}`} />)}</div>
  </>);
}

export function Browse({ country }: { country?: string }) {
  const { cities, categories } = browseCounts(country);
  return (<>
    {cities.length > 0 && <><div className="section-head"><h2>By city</h2></div><div className="browse">{cities.map((c) => <Link key={c.name} href={`/opportunities?q=${encodeURIComponent(c.name)}`}><b>{c.n}</b><span>{c.name}</span></Link>)}</div></>}
    {categories.length > 0 && <><div className="section-head"><h2>By kind of work</h2></div><div className="browse">{categories.map((c) => <Link key={c.name} href={`/opportunities?category=${encodeURIComponent(c.name)}`}><b>{c.n}</b><span>{c.name}</span></Link>)}</div></>}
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
  <ol className="story">{STEPS.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
</>);
