"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mark } from "./Art";
import { Icon, type IconName } from "./Icon";
import { TimeZone } from "./TimeZone";
import { logout } from "@/app/earnos/actions";

type Item = [href: string, label: string, icon: IconName];
const PUBLIC: Item[] = [["/", "Home", "home"], ["/opportunities", "Opportunities", "search"], ["/business", "Business", "shop"], ["/construction", "Construction", "hardhat"], ["/saved", "Saved", "bookmark"], ["/tools", "Tools", "wrench"], ["/library", "Posts", "image"], ["/blog", "Blog", "draft"], ["/about", "About", "user"]];
const OWNER: Item[] = [["/earnos/brain", "Brain", "chat"], ["/earnos", "Today", "today"], ["/library", "Post", "image"], ["/blog", "Blog", "draft"]];
const GROUPS: [string, Item[]][] = [
  ["Find", [["/earnos/find", "Leads", "search"], ["/earnos/opportunities?type=government_tender", "Contracts", "draft"], ["/earnos/opportunities?type=freelance", "Jobs", "globe"], ["/earnos/leads", "Add your own", "plus"], ["/business", "By business", "shop"], ["/earnos/radar", "Market radar", "sources"]]],
  ["Reach", [["/earnos/calls", "Calls", "phone"], ["/earnos/contacts", "Contacts", "people"], ["/earnos/connectors", "Connectors", "globe"]]],
  ["Track", [["/earnos/pipeline", "Pipeline", "pipeline"], ["/earnos/money", "Money", "money"], ["/earnos/sources", "Sources", "clock"]]],
];

/** The one menu: a quiet column on the left of a wide screen, a drawer on a phone. */
export function Nav({ owner, preview, member, soon }: { owner: boolean; preview?: boolean; member?: string | null; soon: { id: number; title: string; left: string }[] }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const item = ([href, label, icon]: Item) => {
    const here = href === path || (href !== "/" && href !== "/earnos" && path.startsWith(href + "/"));
    return <li key={href}><Link href={href} aria-current={here ? "page" : undefined} onClick={() => setOpen(false)}><Icon name={icon} />{label}</Link></li>;
  };
  return (
    <header className={open ? "side open" : "side"} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <div className="side-top">
        <Link href={owner ? "/earnos" : "/"} className="brand" onClick={() => setOpen(false)}><Mark size={26} /><span>EarnOS</span></Link>
        <button type="button" className="side-toggle" aria-expanded={open} aria-controls="side-body" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}><Icon name={open ? "close" : "menu"} size={22} /></button>
      </div>
      <div className="side-body" id="side-body">
        <nav aria-label="Main">
          <ul>{(owner ? OWNER : PUBLIC).map(item)}</ul>
          {owner && GROUPS.map(([label, items]) => <details key={label} open={label === "Find" || items.some((i) => path.startsWith(i[0]))}><summary>{label}<Icon name="chevron" size={14} /></summary><ul>{items.map(item)}</ul></details>)}
        </nav>
        {soon.length > 0 && path !== "/" && <section className="side-soon" aria-labelledby="soon-head"><h2 id="soon-head">Closing soon</h2>
          <ul>{soon.map((s) => <li key={s.id}><Link href={`/opportunities/${s.id}`} title={s.title} onClick={() => setOpen(false)}><span>{s.title}</span><em>{s.left}</em></Link></li>)}</ul>
        </section>}
        <div className="side-end">
          <TimeZone />
          {owner ? (<>
            <Link href="/earnos/settings" onClick={() => setOpen(false)}><Icon name="settings" />Settings</Link>
            <form action={logout}><button><Icon name="signout" />Sign out</button></form>
          </>) : member ? <form action={logout}><span className="who" title={member}><Icon name="user" />{member.split("@")[0]}</span><button><Icon name="signout" />Sign out</button></form>
          : !preview && <Link href="/earnos/login" className="signin-link" onClick={() => setOpen(false)}><Icon name="signin" />Sign in</Link>}
        </div>
      </div>
    </header>
  );
}
