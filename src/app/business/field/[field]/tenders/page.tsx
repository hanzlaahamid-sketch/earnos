import Link from "next/link";
import { notFound } from "next/navigation";
import { fieldBySlug } from "@/lib/fields";
import { tradeBySlug } from "@/lib/trades";
import { matchingTenders, type OppRow } from "@/lib/queries";
import { getPlace } from "@/lib/place";
import { OppCard } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tenders in this field" };

export default async function Page({ params }: { params: Promise<{ field: string }> }) {
  const field = fieldBySlug((await params).field);
  if (!field) notFound();
  const country = (await getPlace())?.country;
  // one notice can fit two businesses: it is listed once
  const found = new Map<number, OppRow>();
  for (const slug of field.trades) { const t = tradeBySlug(slug)!; for (const o of matchingTenders(country, t.words, t.categories, 30).rows) found.set(o.id, o); }
  const rows = [...found.values()].sort((a, b) => String(a.closes_at ?? "9").localeCompare(String(b.closes_at ?? "9"))).slice(0, 30);
  return (<>
    <h1>Tenders for {field.name.toLowerCase()}</h1>
    {rows.length === 0 ? <div className="card empty">No open tender fits this field where you are today. <Link href="/opportunities">See all of them</Link></div>
      : <div className="tickets">{rows.map((o) => <OppCard key={o.id} o={o} href={`/opportunities/${o.id}`} />)}</div>}
    <p className="meta">Matched by words in the title and by category, so check the notice before assuming it suits you.</p>
  </>);
}
