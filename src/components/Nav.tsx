"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Art, Mark } from "./Art";
import { Icon, type IconName } from "./Icon";
import { TimeZone } from "./TimeZone";
import { logout } from "@/app/earnos/actions";

interface Card { href: string; title: string; text: string; art: IconName; tag?: string }
const MENUS: { label: string; cards: Card[] }[] = [
  { label: "Find", cards: [
    { href: "/earnos/find", title: "Leads", text: "Businesses with a phone number, by field and city", art: "search", tag: "Start here" },
    { href: "/earnos/opportunities?type=government_tender", title: "Contracts", text: "Government tenders with their deadlines", art: "draft" },
    { href: "/earnos/opportunities?type=freelance", title: "Jobs", text: "Remote work open to your country", art: "globe" },
    { href: "/earnos/leads", title: "Add your own", text: "Type one in or import a list", art: "plus" },
    { href: "/business", title: "By business", text: "Tenders and tools for your line of work", art: "people" },
    { href: "/earnos/radar", title: "Market radar", text: "What is in demand right now", art: "sources" } ] },
  { label: "Reach", cards: [
    { href: "/earnos/calls", title: "Calls", text: "Who to ring next, what to say, one tap result", art: "phone" },
    { href: "/earnos/contacts", title: "Contacts", text: "Messages you send yourself, and replies", art: "people" },
    { href: "/earnos/connectors", title: "Connectors", text: "Send your posts to other websites", art: "globe" } ] },
  { label: "Track", cards: [
    { href: "/earnos/pipeline", title: "Pipeline", text: "Where every deal stands", art: "pipeline" },
    { href: "/earnos/money", title: "Money", text: "What you expect and what actually arrived", art: "money" },
    { href: "/earnos/sources", title: "Sources", text: "Where results come from and when last checked", art: "sources" } ] },
];
const PUBLIC = [["/opportunities", "Opportunities"], ["/business", "Your business"], ["/construction", "Construction"], ["/saved", "Saved"], ["/tools", "Tools"], ["/library", "Posts"], ["/blog", "Blog"], ["/about", "About"]];

export function Nav({ owner, preview, member }: { owner: boolean; preview?: boolean; member?: string | null }) {
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => { document.removeEventListener("keydown", close); document.removeEventListener("pointerdown", close); };
  }, []);

  const menu = MENUS.find((m) => m.label === open);
  return (
    <header className="nav" ref={ref}>
      <div className="bar-row wrap">
        <Link href={owner ? "/earnos" : "/"} className="brand" onClick={() => setOpen(null)}><Mark /><span>EarnOS</span></Link>
        <nav aria-label="Main">
          {owner ? (<>
            <Link href="/earnos" onClick={() => setOpen(null)}>Today</Link>
            <Link href="/earnos/brain" onClick={() => setOpen(null)}>Brain</Link>
            <Link href="/library" onClick={() => setOpen(null)}>Post</Link>
            <Link href="/blog" onClick={() => setOpen(null)}>Blog</Link>
            {MENUS.map((m) => (
              <button key={m.label} type="button" aria-expanded={open === m.label} aria-controls="mega" onClick={() => setOpen(open === m.label ? null : m.label)}>
                {m.label}<Icon name="chevron" size={16} />
              </button>))}
          </>) : PUBLIC.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
        </nav>
        <div className="end">
          <TimeZone />
          {owner ? (<>
            <Link href="/earnos/settings" className="round" aria-label="Settings" title="Settings" onClick={() => setOpen(null)}><Icon name="settings" size={20} /></Link>
            <form action={logout}><button className="pill act"><Icon name="signout" size={18} />Sign out</button></form>
          </>) : member ? <form action={logout} className="row"><span className="who" title={member}><Icon name="user" size={18} />{member.split("@")[0]}</span><button className="pill act"><Icon name="signout" size={18} />Sign out</button></form>
          : !preview && <Link href="/earnos/login" className="pill act"><Icon name="signin" size={18} />Sign in</Link>}
        </div>
      </div>
      {menu && (
        <div className="mega" id="mega">
          <div className="wrap cards">
            {menu.cards.map((c) => (
              <Link key={c.href} href={c.href} className="tall" onClick={() => setOpen(null)}>
                <strong>{c.title}</strong><span>{c.text}</span>{c.tag && <em>{c.tag}</em>}<Art name={c.art} />
              </Link>))}
          </div>
        </div>
      )}
    </header>
  );
}
