import Link from "next/link";
import { getDb } from "@/lib/db";
import { demand } from "@/lib/radar";

export const dynamic = "force-dynamic";
export const metadata = { title: "What is in demand" };

export default function Page() {
  const m = demand(getDb());
  return (<>
    <h1>What is in demand</h1>
    <p className="lede">Counted from the government tenders open on this site right now. It updates as new notices are collected.</p>
    <p>{m.tenders} open tenders, {m.newTenders} of them first seen in the last 7 days.</p>
    <h2>By kind</h2>
    <ul className="index">{m.categories.map((c) => <li key={c.name}><Link href={`/opportunities?category=${encodeURIComponent(c.name)}`}><span>{c.name}</span><b>{c.n}</b></Link></li>)}</ul>
    <h2>Words that come up most</h2>
    <ul className="index">{m.tenderWords.map((w) => <li key={w.word}><Link href={`/opportunities?q=${encodeURIComponent(w.word)}`}><span>{w.word}</span><b>{w.n}</b></Link></li>)}</ul>
    <p className="meta">A word count shows what is being bought, not whether you can win it. <Link href="/business">Find the tools for your line of work</Link>.</p>
  </>);
}
