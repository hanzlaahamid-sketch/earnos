/** Every field on its own, with its own businesses: nothing mixed together. Each leads into that field's site. */
import Link from "next/link";
import Image from "next/image";
import { FIELDS } from "@/lib/fields";
import { tradeBySlug } from "@/lib/trades";
import { matchingTenders } from "@/lib/queries";
import { ROW_PICTURES, TRADE_SLIDES } from "@/lib/slides";
import { Figure } from "./Figure";

export function Fields({ country, mine }: { country?: string; mine?: string }) {
  // the person's own field leads
  const ordered = [...FIELDS].sort((a, b) => Number(b.trades.includes(mine ?? "")) - Number(a.trades.includes(mine ?? "")));
  return (
    <section className="fields-home" aria-labelledby="fields-title">
      <div className="home-head"><h2 id="fields-title">{mine ? "Your field, and the others" : "Choose your field"}</h2><Link href="/business">All fields</Link></div>
      {ordered.map((f) => (
        <article key={f.slug} className="field-block">
          <Link href={`/business/field/${f.slug}`} className="field-face">
            <Image src={`/images/${ROW_PICTURES[f.slug].file}`} alt="" fill sizes="(max-width: 980px) 100vw, 360px" quality={90} />
            <Figure name={f.slug} size={34} />
            {f.trades.includes(mine ?? "") && <b className="yours">Yours</b>}
            <h3>{f.name}</h3>
            <p>{f.line}</p>
            <span>Enter</span>
          </Link>
          <ul>{f.trades.map((slug) => {
            const t = tradeBySlug(slug)!, open = matchingTenders(country, t.words, t.categories, 1).total, picture = TRADE_SLIDES[slug][0];
            return (<li key={slug}><Link href={`/business/${slug}`} title={t.line}>
              <span className="shot"><Image src={`/images/${picture.file}`} alt="" fill sizes="(max-width: 600px) 50vw, 240px" quality={90} /></span>
              <span className="label"><Figure name={slug} size={22} /><strong>{t.name}</strong>{open > 0 && <em>{open} open tender{open > 1 ? "s" : ""}</em>}</span>
            </Link></li>);
          })}</ul>
        </article>))}
    </section>
  );
}
