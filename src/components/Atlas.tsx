import { MicButton } from "./MicButton";

/** The top of the home page: what this is, and one search box, over the full picture. */
export function Atlas({ title, sub, plain }: { title: string; sub: string; plain?: boolean }) {
  return (
    <section className={plain ? "atlas plain" : "atlas"} aria-labelledby="atlas-title">
      <h1 id="atlas-title">{title}</h1>
      <p className="atlas-sub">{sub}</p>
      <form className="ask" action="/opportunities" role="search">
        <input id="home-search" name="q" aria-label="Search tenders" placeholder="Search tenders: road, school, supply…" />
        <MicButton target="home-search" />
        <button>Find opportunities</button>
      </form>
    </section>
  );
}
