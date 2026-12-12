"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mark } from "./Art";
import { Icon, type IconName } from "./Icon";
import { TimeZone } from "./TimeZone";
import { logout } from "@/app/earnos/actions";

type Item = [href: string, label: string, icon: IconName];
const PUBLIC: Item[] = [["/opportunities", "Opportunities", "search"], ["/business", "Business", "shop"], ["/construction", "Construction", "hardhat"], ["/tools", "Tools", "wrench"]];
const MORE: [string, Item[]][] = [["More", [["/saved", "Saved", "bookmark"], ["/library", "Posts", "image"], ["/blog", "Blog", "draft"], ["/about", "About", "user"]]]];
const OWNER: Item[] = [["/earnos/brain", "Brain", "chat"], ["/earnos", "Today", "today"]];
const GROUPS: [string, Item[]][] = [
  ["Find", [["/earnos/find", "Leads", "search"], ["/earnos/opportunities?type=government_tender", "Contracts", "draft"], ["/earnos/opportunities?type=freelance", "Jobs", "globe"], ["/earnos/leads", "Add your own", "plus"], ["/business", "By business", "shop"], ["/earnos/radar", "Market radar", "sources"]]],
  ["Reach", [["/earnos/calls", "Calls", "phone"], ["/earnos/contacts", "Contacts", "people"], ["/earnos/connectors", "Connectors", "globe"], ["/library", "Posts", "image"], ["/blog", "Blog", "draft"]]],
  ["Track", [["/earnos/pipeline", "Pipeline", "pipeline"], ["/earnos/money", "Money", "money"], ["/earnos/sources", "Sources", "clock"]]],
];

/** One bar across the top: the main places as links, the rest in small lists. On a phone it all opens from one button. */
export function Nav({ owner, preview, member }: { owner: boolean; preview?: boolean; member?: string | null }) {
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
  const link = ([href, label, icon]: Item) => <Link key={href} href={href} aria-current={here(href) ? "page" : undefined} onClick={shut}><Icon name={icon} />{label}</Link>;
  return (
    <header className={open ? "top open" : "top"} ref={ref}>
      <div className="top-row">
        <Link href={owner ? "/earnos" : "/"} className="brand" onClick={shut}><Mark size={26} /><span>EarnOS</span></Link>
        <button type="button" className="top-toggle" aria-expanded={open} aria-controls="top-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}><Icon name={open ? "close" : "menu"} size={22} /></button>
        <div className="top-menu" id="top-menu">
          <nav aria-label="Main">
            {(owner ? OWNER : PUBLIC).map(link)}
            {(owner ? GROUPS : MORE).map(([label, items]) => (
              <div className="drop" key={label}>
                <button type="button" aria-expanded={menu === label} onClick={() => setMenu(menu === label ? null : label)}>{label}<Icon name="chevron" size={14} /></button>
                <div className={menu === label ? "drop-list shown" : "drop-list"}>{items.map(link)}</div>
              </div>))}
          </nav>
          <div className="top-end">
            <TimeZone />
            {owner ? (<>
              <Link href="/earnos/settings" aria-label="Settings" title="Settings" onClick={shut}><Icon name="settings" size={18} /><span className="word">Settings</span></Link>
              <form action={logout}><button><Icon name="signout" />Sign out</button></form>
            </>) : member ? <form action={logout}><span className="who" title={member}><Icon name="user" />{member.split("@")[0]}</span><button><Icon name="signout" />Sign out</button></form>
            : !preview && <Link href="/earnos/login" className="signin-link" onClick={shut}><Icon name="signin" />Sign in</Link>}
          </div>
        </div>
      </div>
    </header>
  );
}
