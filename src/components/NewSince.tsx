import { newSince } from "@/lib/new-since";
import { OppCard } from "./ui";

export async function NewSince() {
  const rows = await newSince();
  if (!rows.length) return null;
  return (<>
    <div className="section-head"><h2>New since your last visit ({rows.length === 100 ? "100+" : rows.length})</h2></div>
    <div className="tickets">{rows.slice(0, 3).map((o) => <OppCard key={o.id} o={o} href={`/opportunities/${o.id}`} />)}</div>
  </>);
}
