"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mark } from "./Art";
import { Icon, type IconName } from "./Icon";
import { TimeZone } from "./TimeZone";
import { FIELDS } from "@/lib/fields";
import { logout } from "@/app/earnos/actions";

type Item = [href: string, label: string, icon: IconName];
const PUBLIC: Item[] = [["/brain", "Brain", "mic"], ["/opportunities", "Tenders", "search"], ["/daybook", "Day book", "draft"], ["/feed", "Feed", "video"], ["/news", "News", "globe"]];
const MORE: [string, Item[]][] = [["More", [["/my", "My desk", "home"], ["/tools", "Tools", "wrench"], ["/resources", "Free stuff", "box"], ["/messages", "Messages", "chat"], ["/guides", "Guides", "draft"], ["/pricing", "Pricing", "money"], ["/construction", "Construction", "hardhat"], ["/saved", "Saved", "bookmark"], ["/library", "Posts", "image"], ["/blog", "Blog", "draft"], ["/about", "About", "user"]]]];
const OWNER: Item[] = [["/earnos/me", "My space", "user"], ["/earnos/brain", "Brain", "chat"]];
const OWNER_MORE: [string, Item[]][] = [["More", [["/earnos", "Today", "today"], ["/daybook", "Day book", "draft"], ["/feed", "Feed", "video"], ["/news", "News", "globe"], ["/resources", "Free stuff", "box"]]]];

type Card = [href: string, label: string, icon: IconName, text: string];
const FIELD_ICONS: Record<string, IconName> = { "shops-and-trade": "shop", "construction-and-property": "hardhat", "freelancing-and-entrepreneurship": "globe", "clinics-and-education": "cap", "food-and-farming": "leaf" };
const INDUSTRIES: [string, Card[]] = ["Industries", [...FIELDS.map((f): Card => [`/business/field/${f.slug}`, f.name, FIELD_ICONS[f.slug] ?? "shop", f.line]), ["/business", "All fields", "forward", "Every kind of business on one page"]]];
const GROUPS: [string, Card[]][] = [
  ["Find", [["/earnos/find", "Leads", "search", "Businesses with a phone number, by field and city"], ["/earnos/opportunities?type=government_tender", "Contracts", "draft", "Government tenders with their deadlines"], ["/earnos/opportunities?type=freelance", "Jobs", "globe", "Remote work open to your country"], ["/earnos/leads", "Add your own", "plus", "Type one in or import a list"], ["/business", "By business", "shop", "Tenders and tools for your line of work"], ["/earnos/radar", "Market radar", "sources", "What is in demand right now"]]],
  ["Reach", [["/earnos/contacts", "Contacts", "people", "Messages you send yourself, and replies"], ["/earnos/calls", "Calls", "phone", "Who to ring next and what to say"], ["/earnos/connectors", "Connectors", "globe", "Send your posts to other websites"], ["/library", "Posts", "image", "Pictures and videos on your website"], ["/blog", "Blog", "draft", "Articles on your website"]]],
  ["Track", [["/earnos/pipeline", "Pipeline", "pipeline", "Where every deal stands"], ["/earnos/money", "Money", "money", "What you expect and what arrived"], ["/earnos/sources", "Sources", "clock", "Where results come from and when checked"], ["/earnos/stuck", "Did not work", "search", "What people asked Brain for and did not get"]]],
];

/** One bar across the top: the main places as links, the rest in small lists. On a phone it all opens from one button. */
export function Nav({ owner, preview, member, fresh = 0 }: { owner: boolean; preview?: boolean; member?: string | null; fresh?: number }) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);
  const path = usePathname();
  const shut = () => { setOpen(false); setMenu(null); };

  useEffect(() => {
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) { setOpen(false); setMenu(null); }
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => { document.removeEventListener("keydown", close); document.removeEventListener("pointerdown", close); };
  }, []);

  const here = (href: string) => href === path || (href !== "/earnos" && path.startsWith(href + "/"));
  const link = ([href, label, icon]: Item) => <Link key={href} href={href} aria-current={here(href) ? "page" : undefined} onClick={shut}><Icon name={icon} />{label}{href === "/opportunities" && fresh > 0 && <em className="count" aria-label={`${fresh} new`}>{fresh > 99 ? "99+" : fresh}</em>}</Link>;
  return (
    <header className={open ? "top open" : "top"} ref={ref}>
      <div className="top-row">
        <Link href="/" className="brand" onClick={shut}><Mark size={26} /><span>EarnOS</span></Link>
        <button type="button" className="top-toggle" aria-expanded={open} aria-controls="top-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}><Icon name={open ? "close" : "menu"} size={22} /></button>
        <div className="top-menu" id="top-menu">
          <nav aria-label="Main">
            {(owner ? OWNER : PUBLIC).map(link)}
            {(owner ? [INDUSTRIES, ...GROUPS] : [INDUSTRIES]).map(([label, cards]) => (
              <div className="mega-item" key={label}>
                <button type="button" aria-expanded={menu === label} onClick={() => setMenu(menu === label ? null : label)}>{label}<Icon name="chevron" size={14} /></button>
                <div className={menu === label ? "mega shown" : "mega"}>
                  {cards.map(([href, title, icon, text]) => <Link key={href} href={href} className="mega-card" onClick={shut}><Icon name={icon} size={24} /><strong>{title}</strong><span>{text}</span></Link>)}
                </div>
              </div>))}
            {(owner ? OWNER_MORE : MORE).map(([label, items]) => (
              <div className="drop" key={label}>
                <button type="button" aria-expanded={menu === label} onClick={() => setMenu(menu === label ? null : label)}>{label}<Icon name="chevron" size={14} /></button>
                <div className={menu === label ? "drop-list shown" : "drop-list"}>{items.map(link)}</div>
              </div>))}
          </nav>
          <div className="top-end">
            <TimeZone />
            {owner ? (<>
              <Link href="/messages" aria-label="Messages" title="Messages" onClick={shut}><Icon name="chat" size={18} /><span className="word">Messages</span></Link>
              <Link href="/earnos/settings" aria-label="Settings" title="Settings" onClick={shut}><Icon name="settings" size={18} /><span className="word">Settings</span></Link>
              <form action={logout}><button><Icon name="signout" />Sign out</button></form>
            </>) : member ? <form action={logout}><Link href="/messages" aria-label="Messages" title="Messages" onClick={shut}><Icon name="chat" size={18} /><span className="word">Messages</span></Link><Link href="/profile" title="Your profile" onClick={shut}><Icon name="user" />{member.endsWith("@users.earnos") || !member.endsWith(".earnos") ? member.split("@")[0] : "Account"}</Link><button><Icon name="signout" />Sign out</button></form>
            : !preview && <Link href="/earnos/login" className="signin-link" onClick={shut}><Icon name="signin" />Sign in</Link>}
          </div>
        </div>
      </div>
    </header>
  );
}
