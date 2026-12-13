import Link from "next/link";
import { notFound } from "next/navigation";
import { fieldBySlug } from "@/lib/fields";
import { tradeBySlug, TOOLS } from "@/lib/trades";
import { DESKS } from "@/lib/desks";
import { matchingTenders } from "@/lib/queries";
import { getPlace } from "@/lib/place";
import { isOwner } from "@/lib/auth";
import { rank } from "@/lib/fit";
import { Banner } from "@/components/Banner";
import { FIELD_SLIDES } from "@/lib/slides";
import { CopyText } from "@/components/CopyText";
import { OppCard } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ field: string }> }) {
  const f = fieldBySlug((await params).field);
  return f ? { title: f.name, description: f.line, alternates: { canonical: `/business/field/${f.slug}` } } : {};
}

export default async function Page({ params }: { params: Promise<{ field: string }> }) {
  const field = fieldBySlug((await params).field);
  if (!field) notFound();
  const place = await getPlace(), owner = await isOwner();
  const clients = field.slug === "freelancing-and-entrepreneurship";
  return (<>
    <p className="meta"><Link href="/business">All fields</Link></p>
    <Banner slides={FIELD_SLIDES[field.slug]} title={field.name} sub={field.line} />
    <nav className="jump" aria-label="In this field">
      {field.trades.map((t) => <a key={t} href={`#${t}`}>{tradeBySlug(t)!.name}</a>)}
      {clients && <a href="#clients">Finding clients</a>}
    </nav>
    {field.trades.map((slug) => {
      const trade = tradeBySlug(slug)!, desk = DESKS[slug];
      const found = matchingTenders(place?.country, trade.words, trade.categories, 40);
      const best = rank(found.rows, trade, place?.city ?? "").slice(0, 3);
      return (
        <section key={slug} id={slug} className="niche">
          <div className="niche-head">
            <div><h2>{trade.name}</h2><p>{trade.line}.</p></div>
            <Link className="btn" href={`/business/${slug}`}>Open this page</Link>
          </div>
          <div className="niche-body">
            <div><h3>Every day</h3><ul>{desk.daily.map((d) => <li key={d}>{d}</li>)}</ul></div>
            <div><h3>Keep track of</h3><ul><li><Link href={`/business/${slug}#track`}>{desk.track.title}</Link></li><li><Link href={`/business/${slug}#book`}>Day book</Link></li></ul></div>
            <div><h3>Sums and paperwork</h3><ul>{trade.tools.map((id) => <li key={id}><Link href={`/tools/${id}`}>{TOOLS[id][0]}</Link></li>)}</ul></div>
          </div>
          {best.length > 0 && <><h3>Open tenders that fit ({found.total})</h3><div className="tickets">{best.map(({ o }) => <OppCard key={o.id} o={o} href={`/opportunities/${o.id}`} />)}</div></>}
        </section>);
    })}
    {clients && <section id="clients" className="niche">
      <div className="niche-head"><div><h2>Finding clients</h2><p>Messages you can send today, and where to look.</p></div>
        {owner && <Link className="btn" href="/earnos/find">Find businesses to call</Link>}</div>
      {field.trades.map((slug) => <div key={slug} className="message-block"><h3>{tradeBySlug(slug)!.name}</h3><CopyText text={tradeBySlug(slug)!.message} /></div>)}
    </section>}
  </>);
}
