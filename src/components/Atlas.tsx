import Link from "next/link";
import { Icon, type IconName } from "./Icon";

export interface Stop { href: string; title: string; note: string; icon: IconName; shape: "stamp" | "ticket" | "plate" | "book" }

/** The Rozgaar Atlas: a map of the ways to earn here. Each stop is drawn as the real object it stands for. */
export function Atlas({ title, sub, stops }: { title: string; sub: string; stops: Stop[] }) {
  return (
    <section className="atlas" aria-labelledby="atlas-title">
      <h1 id="atlas-title">{title}</h1>
      <p className="atlas-sub">{sub}</p>
      <form className="ask" action="/opportunities" role="search">
        <input name="q" aria-label="Search tenders" placeholder="Search tenders: road, school, supply…" />
        <button>Find opportunities</button>
      </form>
      <div className="map">
        <svg className="route" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true"><path d="M20 80C120 10 220 10 300 62S470 130 560 60 720 0 790 58s130 52 190-6" /></svg>
        <ol>{stops.map((s) => (
          <li key={s.href}>
            <span className="pin" aria-hidden="true" />
            <Link href={s.href} className={`stop ${s.shape}`}>
              <Icon name={s.icon} size={24} />
              <strong>{s.title}</strong>
              <span>{s.note}</span>
            </Link>
          </li>))}</ol>
      </div>
    </section>
  );
}
