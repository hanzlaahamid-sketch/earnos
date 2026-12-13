import { MicButton } from "./MicButton";

/** The top of the home page: what this is, and one search box, at the top of the signed-in homepage. */
export function Atlas({ title, sub }: { title: string; sub: string }) {
  return (
    <section className="atlas" aria-labelledby="atlas-title">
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
