import Link from "next/link";
import Image from "next/image";
// these six are shown large at the top of the page, so they are not repeated here
const SHORTCUTS = ["/opportunities", "/daybook", "/tools", "/feed", "/news", "/messages"];

/** Every part of the site as a picture card, so nothing has to be found through a menu. */
export const DOORS: [href: string, name: string, picture: string, what: string][] = [
  ["/opportunities", "Tenders", "tenders", "Government contracts with their closing dates"],
  ["/daybook", "Day book", "daybook", "Sales, expenses, credit and what to reorder"],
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

type Plain = [href: string, name: string, about: string];
const MORE: Plain[] = [["/library", "Posts", "Pictures and videos from EarnOS"], ["/blog", "Blog", "Articles on finding work and clients"], ["/pricing", "Pricing", "Free today; paid plans are not open"], ["/about", "About", "How results are checked"], ["/profile", "Your profile", "Your name, colour and who can message you"]];
const OWNER: Plain[] = [["/earnos/me", "My space", "Send a notice, read messages"], ["/earnos/brain", "Brain", "Ask, and have it done"], ["/earnos", "Today", "What needs you now"], ["/earnos/find", "Find leads", "Businesses with a phone number"], ["/earnos/calls", "Calls", "Who to ring next, and what to say"], ["/earnos/contacts", "Contacts", "People you are talking to"], ["/earnos/money", "Money", "Expected and received"], ["/earnos/settings", "Settings", "Change the site"]];

const Row = ({ links, facts }: { links: Plain[]; facts: Record<string, string> }) => <nav className="hub-row">{links.map(([href, name, about]) => <Link key={href} href={href}><strong>{name}</strong><span>{facts[href] ?? about}</span></Link>)}</nav>;

export const Hub = ({ owner, open, facts }: { owner: boolean; open: number; facts: Record<string, string> }) => (<>
  {owner && <section aria-labelledby="hub-own"><h2 id="hub-own">Your workspace</h2><Row links={OWNER} facts={facts} /></section>}
  <section aria-labelledby="hub-all">
    <h2 id="hub-all">And everything else</h2>
    <ul className="hub">{DOORS.filter(([href]) => !SHORTCUTS.includes(href)).map(([href, name, picture, what]) => (
      <li key={href}><Link href={href}>
        <span className="hub-picture"><Image src={`/images/cards/${picture}.jpg`} alt="" fill sizes="(max-width: 760px) 100vw, 540px" quality={90} /></span>
        <strong>{name}</strong>
        <span>{href === "/opportunities" && open > 0 ? `${open} open government contracts` : what}</span>
      </Link></li>))}
    </ul>
    <Row links={MORE} facts={facts} />
  </section>
</>);
