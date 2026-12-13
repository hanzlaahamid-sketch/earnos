import Link from "next/link";
import Image from "next/image";
import { Icon } from "./Icon";

/** Every part of the site as a picture card, so nothing has to be found through a menu. */
export const DOORS: [href: string, name: string, picture: string, what: string][] = [
  ["/opportunities", "Tenders", "tenders", "Government contracts with their closing dates"],
  ["/daybook", "Day book", "daybook", "Sales, expenses, udhaar and what to reorder"],
  ["/feed", "Feed", "feed", "Short business videos for your line of work"],
  ["/news", "News", "news", "Money and business headlines, updated all day"],
  ["/business", "Industries", "industries", "A page for every kind of business"],
  ["/my", "My desk", "desk", "The page for your own trade"],
  ["/tools", "Tools", "tools", "Price a job, plan a bid, check a list"],
  ["/resources", "Free stuff", "free", "3D models, pictures, icons and software"],
  ["/messages", "Messages", "messages", "Talk to other members"],
  ["/construction", "Construction", "construction", "Work for contractors and suppliers"],
  ["/real-estate", "Real estate", "estate", "The property and construction desk"],
  ["/market", "In demand", "demand", "What is being asked for right now"],
  ["/digest", "This week", "week", "The week's notices in one page"],
  ["/saved", "Saved", "saved", "Tenders you kept for later"],
  ["/alerts", "Alerts", "alerts", "Save a search and see what is new"],
  ["/guides", "Guides", "guides", "Plain answers on bidding and shop credit"],
];

type Plain = [href: string, name: string];
const MORE: Plain[] = [["/library", "Posts"], ["/blog", "Blog"], ["/pricing", "Pricing"], ["/about", "About"], ["/profile", "Your profile"]];
const OWNER: Plain[] = [["/earnos/me", "My space"], ["/earnos/brain", "Brain"], ["/earnos", "Today"], ["/earnos/find", "Find leads"], ["/earnos/calls", "Calls"], ["/earnos/contacts", "Contacts"], ["/earnos/money", "Money"], ["/earnos/settings", "Settings"]];

const Row = ({ links }: { links: Plain[] }) => <nav className="hub-row">{links.map(([href, name]) => <Link key={href} href={href}>{name}<Icon name="forward" size={14} /></Link>)}</nav>;

export const Hub = ({ owner, open }: { owner: boolean; open: number }) => (<>
  {owner && <section aria-labelledby="hub-own"><h2 id="hub-own">Your workspace</h2><Row links={OWNER} /></section>}
  <section aria-labelledby="hub-all">
    <h2 id="hub-all">Everything in one place</h2>
    <ul className="hub">{DOORS.map(([href, name, picture, what]) => (
      <li key={href}><Link href={href}>
        <span className="hub-picture"><Image src={`/images/cards/${picture}.jpg`} alt="" fill sizes="(max-width: 760px) 50vw, 270px" quality={90} /></span>
        <strong>{name}</strong>
        <span>{href === "/opportunities" && open > 0 ? `${open} open government contracts` : what}</span>
      </Link></li>))}
    </ul>
    <Row links={MORE} />
  </section>
</>);
