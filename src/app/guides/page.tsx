import Link from "next/link";
import { GUIDES } from "@/lib/guides";

export const metadata = { title: "Guides", description: "Short, practical answers about tenders, bidding and keeping a shop's accounts in Pakistan.", alternates: { canonical: "/guides" } };

export default function Page() {
  return (<>
    <h1>Guides</h1>
    <p className="lede">Short answers to one question each.</p>
    <div className="grid g3">{GUIDES.map((g) => <Link key={g.slug} href={`/guides/${g.slug}`} className="card guide-card"><strong>{g.title}</strong><span>{g.description}</span></Link>)}</div>
  </>);
}
