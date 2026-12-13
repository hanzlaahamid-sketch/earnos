import Link from "next/link";
import { notFound } from "next/navigation";
import { fieldBySlug } from "@/lib/fields";
import { tradeBySlug } from "@/lib/trades";
import { matchingTenders } from "@/lib/queries";
import { getPlace } from "@/lib/place";
import { Banner } from "@/components/Banner";
import { FIELD_SLIDES } from "@/lib/slides";
import { Figure } from "@/components/Figure";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ field: string }> }) {
  const f = fieldBySlug((await params).field);
  return f ? { title: f.name, description: f.line, alternates: { canonical: `/business/field/${f.slug}` } } : {};
}

export default async function Page({ params }: { params: Promise<{ field: string }> }) {
  const field = fieldBySlug((await params).field);
  if (!field) notFound();
  const country = (await getPlace())?.country, base = `/business/field/${field.slug}`;
  const rooms: [href: string, name: string, text: string, figure: string][] = [
    [`${base}/businesses`, "Businesses", "Daily jobs and trackers for each kind", "shopkeeper"],
    [`${base}/tenders`, "Tenders", "Government work that fits this field", "find"],
    [`${base}/tools`, "Tools", "Sums, paperwork and messages to send", "price"],
    [`${base}/videos`, "Videos", "Short lessons from people who do it", "watch"],
  ];
  return (<>
    <Banner slides={FIELD_SLIDES[field.slug]} title={field.name} sub={field.line} />
    <ul className="rooms">{rooms.map(([href, name, text, figure]) => <li key={href}><Link href={href}><Figure name={figure} size={32} /><strong>{name}</strong><span>{text}</span></Link></li>)}</ul>
    <h2>Your business</h2>
    <ul className="rooms">{field.trades.map((slug) => {
      const t = tradeBySlug(slug)!, open = matchingTenders(country, t.words, t.categories, 1).total;
      return (<li key={slug}><Link href={`/business/${slug}`}><Figure name={slug} size={32} /><strong>{t.name}</strong><span>{t.line}</span>{open > 0 && <em>{open} open tender{open > 1 ? "s" : ""}</em>}</Link></li>);
    })}</ul>
  </>);
}
