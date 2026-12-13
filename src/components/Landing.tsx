/** What a visitor sees before signing in: what this is, the way in, and a search. The full homepage comes after. */
import Link from "next/link";
import { GoogleButton } from "./GoogleButton";
import { MicButton } from "./MicButton";

const POINTS: [title: string, text: string, href: string, link: string][] = [
  ["Win work", "Government tenders with their closing dates, each linked to the official notice.", "/opportunities", "See open tenders"],
  ["Run your shop", "Sales, expenses, credit reminders and what to reorder, kept on your own phone.", "/daybook", "Open the day book"],
  ["Stay ahead", "Business videos and headlines chosen for your line of work.", "/news", "Read the news"],
  ["Find your field", "A page for every kind of business, with its own tools.", "/business", "Choose yours"],
];

export function Landing({ title, sub, clientId, plain }: { title: string; sub: string; clientId: string; plain?: boolean }) {
  return (<>
    <section className={plain ? "landing plain" : "landing"} aria-labelledby="landing-title">
      <h1 id="landing-title">{title}</h1>
      <p>{sub}</p>
      <div className="landing-in">
        {clientId ? <GoogleButton clientId={clientId} /> : <Link className="btn" href="/earnos/login">Sign in</Link>}
        <Link className="btn ghost" href="/earnos/login">More ways to sign in</Link>
        <span className="meta">Sign in to open your own homepage.</span>
      </div>
      <form className="ask" action="/opportunities" role="search">
        <input id="home-search" name="q" aria-label="Search tenders" placeholder="Search tenders: road, school, supply…" />
        <MicButton target="home-search" />
        <button>Find opportunities</button>
      </form>
    </section>
    <ul className="points">{POINTS.map(([name, text, href, link]) => (
      <li key={name}><h2>{name}</h2><p>{text}</p><Link href={href}>{link}</Link></li>))}
    </ul>
    <p className="backers">Want to back what we are building? <Link href="/invest">Become an investor</Link></p>
  </>);
}
