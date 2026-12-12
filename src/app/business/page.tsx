import Link from "next/link";
import { TRADES } from "@/lib/trades";

export const metadata = { title: "Your business" };

export default function Page() {
  return (<>
    <h1>What do you do?</h1>
    <p className="lede">Pick your line of work. You get the open tenders that fit it, the tools for it, what to do this week and a message to send.</p>
    <div className="browse">{TRADES.map((t) => <Link key={t.slug} href={`/business/${t.slug}`}><strong>{t.name}</strong><span>{t.line}</span></Link>)}</div>
  </>);
}
