import Image from "next/image";
import Link from "next/link";
import { Icon, type IconName } from "./Icon";

interface Card { href: string; title: string; text: string; icon: IconName; outside?: boolean }

/** The New York front page. US government tenders are not collected here yet, so it says so and links to the official site. */
export function UsHome({ owner, title, subtitle }: { owner: boolean; title: string; subtitle: string }) {
  const cards: Card[] = [
    owner ? { href: "/earnos/find", title: "Real estate leads", text: "Agents and property firms with a phone number, city by city", icon: "phone" }
      : { href: "/saved", title: "Saved", text: "Keep what you want to come back to, in this browser", icon: "draft" },
    owner ? { href: "/earnos/opportunities?type=freelance", title: "Remote jobs", text: "Freelance and remote work open to your country", icon: "globe" }
      : { href: "/tools", title: "Bid planner", text: "Work backwards from any deadline", icon: "clock" },
    { href: "https://sam.gov/search/", title: "Federal contracts", text: "The official US government site for contract opportunities", icon: "pipeline", outside: true },
    owner ? { href: "/earnos/brain", title: "Brain", text: "Say what you need, in whatever English you talk", icon: "chat" }
      : { href: "/blog", title: "Notes", text: "Finding and winning work", icon: "chat" },
  ];
  return (<>
    <section className="ny-hero">
      <Image src="/images/ny-realestate.jpg" alt="Manhattan apartment towers and brownstone houses at dusk" fill priority sizes="100vw" />
      <div>
        <p className="ny-tag">New York edition</p>
        <h1>{title || "Find the work. Close the deal."}</h1>
        <p>{subtitle || "Property leads, remote jobs and contracts, with a link back to where each one came from."}</p>
        <p className="row">
          <Link className="btn" href={owner ? "/earnos/find" : "/opportunities"}>{owner ? "Find property leads" : "See opportunities"}</Link>
          <Link className="btn ny-quiet" href={owner ? "/earnos/brain" : "/earnos/login"}>{owner ? "Ask Brain" : "Sign in"}</Link>
        </p>
      </div>
    </section>
    <div className="ny-grid">{cards.map((c) => (
      <Link key={c.title} href={c.href} className="ny-card" {...(c.outside ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        <Icon name={c.icon} size={22} /><strong>{c.title}{c.outside ? " ↗" : ""}</strong><span>{c.text}</span>
      </Link>))}</div>
    <p className="meta ny-note">US government tenders are not collected here yet. Nothing on this page promises work or income.</p>
  </>);
}
