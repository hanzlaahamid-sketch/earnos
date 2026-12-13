"use client";
/** The big bar on the homepage: it says what it is about to do while you type, then does it. */
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseCommand, type Plan } from "@/lib/command";
import { today } from "@/lib/daybook";
import { money } from "@/lib/calc";
import { readAlerts, writeAlerts, withSearch } from "@/lib/alerts-store";
import { openApp, APPS, launch } from "@/lib/apps";
import { MicButton } from "./MicButton";
import { Icon } from "./Icon";

const EXAMPLES = ["sold 500 to Ali", "Sana owes 900", "quotation for 20 chairs at 1500", "road tenders", "how do I get more customers?"];
const read = <T,>(key: string, or: T): T => { try { return (JSON.parse(localStorage.getItem(`earnos:${key}`) ?? "null") as T) ?? or; } catch { return or; } };
const keep = (key: string, value: unknown) => { try { localStorage.setItem(`earnos:${key}`, JSON.stringify(value)); } catch { /* private window */ } };

function describe(p: Plan): string {
  switch (p.kind) {
    case "sale": return `Write a sale of ${money(p.amount)}${p.note ? ` (${p.note})` : ""} in your day book`;
    case "expense": return `Write a cost of ${money(p.amount)}${p.note ? ` (${p.note})` : ""} in your day book`;
    case "gave": return `Add ${money(p.amount)} to what ${p.name} owes you`;
    case "got": return `Record ${money(p.amount)} received from ${p.name}`;
    case "quote": return `Start a quotation: ${p.qty} × ${p.item}${p.price ? ` at ${money(p.price)}` : ""}`;
    case "margin": return `Work out your margin: buy ${money(p.cost)}, sell ${money(p.price)}`;
    case "alert": return `Alert you about “${p.q}” tenders`;
    case "go": return p.label;
    case "ask": return "Ask, and get an answer for your work";
    default: return `Search tenders for “${p.q}”`;
  }
}

interface Done { text: string; href?: string; link?: string; undo?: () => void; links?: { label: string; href: string }[] }

export function CommandBar({ owner }: { owner: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const [busy, setBusy] = useState(false);
  const plan = parseCommand(text, true);

  function write(key: "daybook" | "khata", row: { id: number }, said: string) {
    keep(key, [row, ...read<{ id: number }[]>(key, [])]);
    setDone({ text: said, href: "/daybook", link: "Open the day book", undo: () => { keep(key, read<{ id: number }[]>(key, []).filter((x) => x.id !== row.id)); setDone({ text: "Taken out again." }); } });
    setText("");
  }

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!plan || busy) return;
    const app = openApp(text);
    if (app) {
      const { name, href } = APPS[app];
      setDone({ text: `Opening ${name}. If nothing happens, this device has no app for it.` }); setText("");
      launch(href);
      return;
    }
    const id = Date.now(), on = today();
    if (plan.kind === "sale" || plan.kind === "expense") return write("daybook", { id, on, kind: plan.kind, amount: plan.amount, note: plan.note } as { id: number }, `Saved: ${plan.kind === "sale" ? "sale" : "cost"} of ${money(plan.amount)}${plan.note ? ` (${plan.note})` : ""}.`);
    if (plan.kind === "gave" || plan.kind === "got") return write("khata", { id, name: plan.name, amount: plan.amount, gave: plan.kind === "gave", note: "", on } as { id: number }, plan.kind === "gave" ? `Saved: ${plan.name} owes ${money(plan.amount)} more.` : `Saved: ${money(plan.amount)} received from ${plan.name}.`);
    if (plan.kind === "quote") {
      const old = read("quote", { from: "", to: "", kind: "Quotation", tax: "0", discount: "0", note: "Valid for 15 days." });
      keep("quote", { ...old, lines: [{ id, name: plan.item, qty: String(plan.qty), price: plan.price ? String(plan.price) : "" }] });
      return router.push("/tools/quote");
    }
    if (plan.kind === "margin") { keep("margin", { cost: String(plan.cost), price: String(plan.price), fixed: "", target: "30" }); return router.push("/tools/margin"); }
    if (plan.kind === "alert") { writeAlerts(withSearch(readAlerts(), plan.q, "")); return router.push("/alerts"); }
    if (plan.kind === "go") return router.push(plan.href);
    if (plan.kind === "search") return router.push(`/opportunities?q=${encodeURIComponent(plan.q)}`);
    if (plan.kind !== "ask") return;
    setBusy(true); setDone({ text: "Working on it…" });
    if (!owner) {
      try {
        const r = (await (await fetch("/api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: plan.q }) })).json()) as { ok: boolean; text?: string; message?: string; left?: number };
        setDone({ text: r.ok ? r.text! : (r.message ?? "That did not work.") });
        if (r.ok) setText("");
      } catch { setDone({ text: "No connection just now. Try again." }); }
      return setBusy(false);
    }
    try {
      const body = new FormData();
      body.set("message", plan.q); body.set("chat", "new");
      const r = (await (await fetch("/api/brain", { method: "POST", body })).json()) as { ok: boolean; message: string; turns?: { reply: { text: string; links?: { label: string; href: string }[] } }[] };
      const reply = r.turns?.at(-1)?.reply;
      setDone({ text: reply?.text ?? r.message, links: reply?.links, href: "/earnos/brain", link: "Open Brain" });
      if (r.ok) setText("");
    } catch { setDone({ text: "No connection just now. Try again." }); }
    setBusy(false);
  }

  return (
    <div className="command">
      <form onSubmit={run}>
        <input id="home-search" value={text} onChange={(e) => { setText(e.target.value); setDone(null); }} aria-label="Tell EarnOS what you need" placeholder="Type or say what you need…" autoComplete="off" enterKeyHint="go" />
        <MicButton target="home-search" />
        <button type="submit" aria-label="Do it" disabled={!plan || busy}><Icon name="forward" size={22} /></button>
      </form>
      <div className="command-say" role="status">
        {done ? <><p>{done.text}</p>
          {done.undo && <button type="button" onClick={done.undo}>Undo</button>}
          {done.links?.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}
          {done.href && <Link href={done.href}>{done.link}</Link>}</>
          : plan ? <p><kbd>Enter</kbd> {openApp(text) ? `Open ${APPS[openApp(text)!].name} on this device` : describe(plan)}</p>
          : <><Link href="/brain">Open Brain</Link><span>or try</span>{EXAMPLES.map((x) => <button key={x} type="button" onClick={() => { setText(x); document.getElementById("home-search")?.focus(); }}>{x}</button>)}</>}
      </div>
    </div>
  );
}
