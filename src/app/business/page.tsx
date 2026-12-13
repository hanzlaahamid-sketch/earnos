import Link from "next/link";
import { FIELDS } from "@/lib/fields";
import { tradeBySlug } from "@/lib/trades";
import { Photo } from "@/components/Photo";
import { Slideshow } from "@/components/Slideshow";
import { FIELD_SLIDES, WORK_SLIDES } from "@/lib/slides";
import { Icon } from "@/components/Icon";

export const metadata = { title: "Industries", description: "Tools, trackers and tenders grouped by field: shops, construction, freelancing, clinics, food and farming." };

export default function Page() {
  return (<>
    <header className="opening">
      <h1>Choose your field</h1>
      <p>Each one has a page for every kind of business inside it.</p>
    </header>
    <div className="wide-show"><Slideshow slides={WORK_SLIDES} priority /></div>
    <div className="fields-list">{FIELDS.map((f) => (
      <section key={f.slug} className="field-row">
        <Link href={`/business/field/${f.slug}`} className="field-photo" tabIndex={-1} aria-hidden="true"><Photo file={FIELD_SLIDES[f.slug][0].file} alt="" /></Link>
        <div>
          <h2><Link href={`/business/field/${f.slug}`}>{f.name}</Link></h2>
          <p>{f.line}</p>
          <ul>{f.trades.map((t) => <li key={t}><Link href={`/business/${t}`}>{tradeBySlug(t)!.name}<Icon name="forward" size={14} /></Link></li>)}</ul>
        </div>
      </section>))}
    </div>
  </>);
}
