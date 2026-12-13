import Link from "next/link";
import { Icon, type IconName } from "./Icon";

/** Every part of the site as a card, so nothing has to be found through a menu. */
type Door = [href: string, name: string, icon: IconName, what: string];

const EVERYONE: Door[] = [
  ["/opportunities", "Tenders", "search", "Government contracts with their closing dates"],
  ["/daybook", "Day book", "draft", "Sales, expenses, udhaar and what to reorder"],
  ["/feed", "Feed", "video", "Short business videos for your line of work"],
  ["/news", "News", "globe", "Money and business headlines, updated all day"],
  ["/business", "Industries", "shop", "A page for every kind of business"],
  ["/my", "My desk", "home", "The page for your own trade"],
  ["/tools", "Tools", "wrench", "Price a job, plan a bid, check a list"],
  ["/resources", "Free stuff", "box", "3D models, pictures, icons and software"],
  ["/messages", "Messages", "chat", "Talk to other members"],
  ["/construction", "Construction", "hardhat", "Work for contractors and suppliers"],
  ["/real-estate", "Real estate", "house", "The property and construction desk"],
  ["/market", "In demand", "pipeline", "What is being asked for right now"],
  ["/digest", "This week", "today", "The week's notices in one page"],
  ["/saved", "Saved", "bookmark", "Tenders you kept for later"],
  ["/alerts", "Alerts", "bell", "Save a search and see what is new"],
  ["/guides", "Guides", "bulb", "Plain answers on bidding and shop credit"],
  ["/library", "Posts", "image", "Pictures and videos from EarnOS"],
  ["/blog", "Blog", "clip", "Articles on finding work and clients"],
  ["/pricing", "Pricing", "money", "What is free and what is coming"],
  ["/about", "About", "user", "How results are checked"],
];

const OWNER: Door[] = [
  ["/earnos/me", "My space", "lock", "Your private page"],
  ["/earnos/brain", "Brain", "mic", "Ask, and have it done"],
  ["/earnos", "Today", "check", "What needs you today"],
  ["/earnos/find", "Find leads", "people", "Businesses with a phone number"],
  ["/earnos/calls", "Calls", "phone", "Who to ring next"],
  ["/earnos/contacts", "Contacts", "mail", "Messages you send yourself"],
  ["/earnos/money", "Money", "money", "Expected and received"],
  ["/earnos/settings", "Settings", "settings", "Change the site"],
];

const Cards = ({ doors }: { doors: Door[] }) => (
  <ul className="hub">{doors.map(([href, name, icon, what]) => (
    <li key={href}><Link href={href}>
      <span className="orb" aria-hidden="true"><Icon name={icon} size={24} /></span>
      <strong>{name}</strong><span>{what}</span>
      <Icon name="forward" size={16} />
    </Link></li>))}
  </ul>
);

export const Hub = ({ owner, open }: { owner: boolean; open: number }) => (<>
  {owner && <section aria-labelledby="hub-own"><h2 id="hub-own">Your workspace</h2><Cards doors={OWNER} /></section>}
  <section aria-labelledby="hub-all">
    <h2 id="hub-all">Everything in one place</h2>
    <Cards doors={EVERYONE.map((d): Door => (d[0] === "/opportunities" && open > 0 ? [d[0], d[1], d[2], `${open} open government contracts`] : d))} />
  </section>
</>);
