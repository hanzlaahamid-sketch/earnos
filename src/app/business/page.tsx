import Link from "next/link";
import { TRADES } from "@/lib/trades";

export const metadata = { title: "Your business" };

export default function Page() {
  return (<>
    <h1>Tools by trade</h1>
    <p className="lede">Choose your work to see matching tenders, the sums you need and a message you can send today.</p>
    <ul className="rows">{TRADES.map((t) => <li key={t.slug}><Link href={`/business/${t.slug}`}><strong>{t.name}</strong><span>{t.line}</span></Link></li>)}</ul>
  </>);
}
