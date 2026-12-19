"use client";
/** Brain as a till: you say what you want, and it prints a receipt for each thing it did, with a way to undo. */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, MapPin, NotebookPen, Smartphone, Mic, ArrowUp, type LucideIcon } from "lucide-react";
import { parseAgent, one, type Action, type Permission } from "@/lib/agent";
import { today, totals, owing, toReorder, reminder, type Entry, type Credit, type Item } from "@/lib/daybook";
import { money } from "@/lib/calc";
import { cleanNumber, forWhatsApp } from "@/lib/phone";
import { readAlerts, writeAlerts, withSearch } from "@/lib/alerts-store";
import { APPS, launch } from "@/lib/apps";
import { readNotes, writeNotes } from "./Notepad";
import { remember } from "@/lib/remember";
import { pcOrders, askComputer, HELPER_FILE, type PcOrder } from "@/lib/helper";
import { ComputerLink } from "./ComputerLink";
import { BrainActions } from "./BrainActions";
import { Stuck } from "./Stuck";
import { summary } from "@/lib/summary";
import { BrainBackdrop, useBrainPrefs } from "./BrainBackdrop";
import { BrainCustomize } from "./BrainCustomize";

interface Button { label: string; href?: string; run?: () => void }
interface Slip { id: number; said: string; title: string; lines?: string[]; buttons?: Button[]; undo?: () => void; stamp?: "Done" | "Ready" | "Ask" }
type Allowed = Record<Permission, boolean>;
const START: Allowed = { records: true, apps: true, notify: false, location: false };
const SWITCHES: [Permission, string, string, LucideIcon][] = [["records", "My records", "Write sales, credit, stock and reminders", NotebookPen], ["apps", "Phone apps", "Open calls, WhatsApp, email and maps", Smartphone], ["notify", "Notifications", "Tell me when a reminder is due", Bell], ["location", "Location", "Use where I am, when I ask", MapPin]];

const read = <T,>(key: string, or: T): T => { try { return (JSON.parse(localStorage.getItem(`earnos:${key}`) ?? "null") as T) ?? or; } catch { return or; } };
const keep = (key: string, value: unknown) => { try { localStorage.setItem(`earnos:${key}`, JSON.stringify(value)); } catch { /* private window */ } };
const at = (time: number) => new Date(time).toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" });
interface Later { id: number; what: string; at: number }

/** A calendar entry rings even when the site is closed, which a web page cannot do by itself. */
function calendarFile(r: Later) {
  const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const clean = r.what.replace(/[\\;,]/g, (c) => `\\${c}`);
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//EarnOS//EN", "BEGIN:VEVENT", `UID:${r.id}@earnos`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(r.at)}`, `DTEND:${stamp(r.at + 900_000)}`, `SUMMARY:${clean}`, "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", `DESCRIPTION:${clean}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  save(new Blob([ics], { type: "text/calendar" }), "reminder.ics");
}
function save(data: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data); a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

const WIDE = "(min-width: 861px)";
const onResize = (changed: () => void) => { const m = window.matchMedia(WIDE); m.addEventListener("change", changed); return () => m.removeEventListener("change", changed); };

export function Till({ signedIn, owner }: { signedIn: boolean; owner: boolean }) {
  const router = useRouter();
  const wide = useSyncExternalStore(onResize, () => window.matchMedia(WIDE).matches, () => true);
  const [slips, setSlips] = useState<Slip[]>([]);
  const [text, setText] = useState("");
  const [allowed, setAllowed] = useState<Allowed>(START);
  const [hearing, setHearing] = useState(false);
  const [linked, setLinked] = useState(false);
  const prefs = useBrainPrefs();
  const rights = useRef<Allowed>(START);
  const end = useRef<HTMLDivElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const next = useRef(1);
  const chatRef = useRef<string>("new");
  const historyRef = useRef<{ role: "user" | "assistant"; text: string }[]>([]);

  const print = useCallback((slip: Omit<Slip, "id">) => { const id = next.current++; setSlips((s) => [...s.slice(-30), { ...slip, id }]); return id; }, []);
  const change = (id: number, part: Partial<Slip>) => setSlips((s) => s.map((x) => (x.id === id ? { ...x, ...part } : x)));

  const ring = useCallback((r: Later) => {
    print({ said: "Reminder", title: r.what, lines: [`It is time (${at(r.at)}).`], stamp: "Ready" });
    navigator.vibrate?.([200, 100, 200]);
    if (rights.current.notify && typeof Notification !== "undefined" && Notification.permission === "granted") new Notification("EarnOS reminder", { body: r.what, tag: String(r.id) });
    keep("reminders", read<Later[]>("reminders", []).filter((x) => x.id !== r.id));
  }, [print]);
  // a page can only keep a timer while it is open, and only for the day ahead
  const arm = useCallback((r: Later) => { const wait = r.at - Date.now(); if (wait < 86_400_000) window.setTimeout(() => { if (read<Later[]>("reminders", []).some((x) => x.id === r.id)) ring(r); }, Math.max(0, wait)); }, [ring]);

  useEffect(() => {
    const kept = { ...START, ...read<Partial<Allowed>>("brain", {}) };
    rights.current = kept;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- permissions and reminders live only in this browser
    setAllowed(kept);
    setLinked(!!read<string>("helper", ""));
    for (const r of read<Later[]>("reminders", [])) arm(r);
    // once a day, Brain opens with where things stand
    if (read<string>("summarised", "") !== today()) {
      const s = summary(read<Entry[]>("daybook", []), read<Credit[]>("khata", []), read<Item[]>("stock", []));
      if (s) { keep("summarised", today()); print({ said: "Summary", title: s.title, lines: s.lines, stamp: "Ready" }); }
    }
  }, [arm, print]);
  useEffect(() => { if (slips.length) end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [slips.length]);

  async function setRight(what: Permission, on: boolean): Promise<boolean> {
    let ok = on;
    // the device asks for itself; a "no" there stays a no
    if (on && what === "notify") ok = typeof Notification !== "undefined" && (await Notification.requestPermission()) === "granted";
    if (on && what === "location") ok = await new Promise<boolean>((done) => (navigator.geolocation ? navigator.geolocation.getCurrentPosition(() => done(true), () => done(false), { timeout: 10_000 }) : done(false)));
    rights.current = { ...rights.current, [what]: ok };
    setAllowed(rights.current); keep("brain", rights.current);
    return ok;
  }

  /** Does one thing and prints what happened. */
  async function act(a: Action, said: string): Promise<void> {
    const id = Date.now() + next.current, on = today();
    const need = (what: Permission, then: () => void) => {
      if (rights.current[what]) return then();
      const slip = print({ said, title: `Allow “${SWITCHES.find((s) => s[0] === what)![1]}” first`, stamp: "Ask", buttons: [{ label: "Allow and do it", run: () => { void setRight(what, true).then((ok) => { change(slip, { buttons: [], title: ok ? "Allowed" : "Your device said no", stamp: ok ? "Done" : "Ask" }); if (ok) void act(a, said); }); } }] });
    };
    const undoRow = (key: string) => () => keep(key, read<{ id: number }[]>(key, []).filter((x) => x.id !== id));
    switch (a.kind) {
      case "sale": case "expense": return need("records", () => {
        keep("daybook", [{ id, on, kind: a.kind, amount: a.amount, note: a.note }, ...read<Entry[]>("daybook", [])]);
        print({ said, title: `${a.kind === "sale" ? "Sale" : "Cost"} ${money(a.amount)}`, lines: a.note ? [a.note] : [], stamp: "Done", undo: undoRow("daybook"), buttons: [{ label: "Day book", href: "/daybook" }] });
      });
      case "gave": case "got": return need("records", () => {
        keep("khata", [{ id, name: a.name, amount: a.amount, gave: a.kind === "gave", note: "", on }, ...read<Credit[]>("khata", [])]);
        const due = owing(read<Credit[]>("khata", [])).find((d) => d.name.toLowerCase() === a.name.toLowerCase())?.amount ?? 0;
        print({ said, title: a.kind === "gave" ? `${a.name} owes ${money(a.amount)} more` : `${money(a.amount)} from ${a.name}`, lines: [`Balance now ${money(due)}`], stamp: "Done", undo: undoRow("khata") });
      });
      case "stock": return need("records", () => {
        keep("stock", [...read<Item[]>("stock", []), { id, name: a.item, qty: a.qty, low: Math.max(1, Math.round(a.qty / 5)), buy: a.buy, sell: a.sell }]);
        print({ said, title: `${a.qty} × ${a.item} on the shelf`, lines: [`Buy ${money(a.buy)}, sell ${money(a.sell)}`], stamp: "Done", undo: undoRow("stock"), buttons: [{ label: "Stock list", href: "/tools/stock" }] });
      });
      case "note": return need("records", () => {
        const before = readNotes();
        writeNotes(before ? `${before}\n${a.text}` : a.text);
        print({ said, title: "Written in your notepad", lines: [a.text], stamp: "Done", undo: () => writeNotes(before), buttons: [{ label: "Open notepad", href: "/notes" }] });
      });
      case "today": {
        const t = totals(read<Entry[]>("daybook", []), read<Credit[]>("khata", []), on);
        return void print({ said, title: "Today", lines: [`Sales ${money(t.sales)}`, `Costs ${money(t.expenses)}`, `Cash ${money(t.cash)}`, `Credit given ${money(t.given)}`], stamp: "Ready" });
      }
      case "summary": {
        const s = summary(read<Entry[]>("daybook", []), read<Credit[]>("khata", []), read<Item[]>("stock", []));
        return void print({ said, title: s?.title ?? "Nothing to sum up yet", lines: s?.lines ?? ["Tell me a sale or a cost first."], stamp: "Ready" });
      }
      case "owes": {
        const debts = owing(read<Credit[]>("khata", []));
        return void print({ said, title: debts.length ? "Who owes you" : "Nobody owes you anything", lines: debts.slice(0, 12).map((d) => `${d.name} ${money(d.amount)}`), stamp: "Ready" });
      }
      case "low": {
        const low = toReorder(read<Item[]>("stock", []));
        return void print({ said, title: low.length ? "Running low" : "Nothing is low", lines: low.map((i) => `${i.name}: ${i.qty} left`), stamp: "Ready" });
      }
      case "nudge": return need("apps", () => {
        const due = owing(read<Credit[]>("khata", [])).find((d) => d.name.toLowerCase() === a.name.toLowerCase());
        if (!due) return void print({ said, title: `${a.name} owes nothing in your book`, stamp: "Ask" });
        const number = cleanNumber(read<Record<string, string>>("phones", {})[due.name] ?? ""), words = reminder(due.name, money(due.amount), read("shop", ""));
        print({ said, title: `Message for ${due.name}`, lines: [words], stamp: "Ready", buttons: [{ label: "Open WhatsApp", href: `https://wa.me/${number ? forWhatsApp(number) : ""}?text=${encodeURIComponent(words)}` }] });
      });
      case "reminder": return need("records", () => {
        const r = { id, what: a.what, at: a.at };
        keep("reminders", [...read<Later[]>("reminders", []), r]); arm(r);
        print({ said, title: `I will remind you ${at(a.at)}`, lines: [a.what, rights.current.notify ? "A notification appears while EarnOS is open." : "Allow notifications, or add it to your calendar so it rings when the site is closed."], stamp: "Done", undo: undoRow("reminders"), buttons: [{ label: "Add to calendar", run: () => calendarFile(r) }] });
      });
      case "open": return need("apps", () => {
        const app = APPS[a.app];
        print({ said, title: `Opening ${app.name}`, lines: ["If nothing opened, press the button. A computer needs an app for this; a phone has one."], stamp: "Ready", buttons: [{ label: `Open ${app.name}`, href: app.href }] });
        launch(app.href);
      });
      case "call": case "sms": case "whatsapp": case "email": return need("apps", () => {
        // a name is looked up among the numbers saved in the day book
        const byName = a.kind === "call" && !/\d/.test(a.to);
        const saved = byName ? Object.entries(read<Record<string, string>>("phones", {})).find(([name]) => name.toLowerCase() === a.to.toLowerCase())?.[1] : a.to;
        const n = cleanNumber(saved ?? "") ?? (saved ?? "").replace(/[^\d+]/g, "");
        const href = a.kind === "call" ? `tel:${n}` : a.kind === "sms" ? `sms:${n}?body=${encodeURIComponent(a.text)}` : a.kind === "email" ? `mailto:${a.to}?body=${encodeURIComponent(a.text)}` : `https://wa.me/${forWhatsApp(n)}?text=${encodeURIComponent(a.text)}`;
        print({ said, title: `${a.kind === "call" ? "Call" : a.kind === "email" ? "Email" : "Message"} ${a.to}`, lines: byName && !n ? [`No number saved for ${a.to}. The phone opens so you can pick them.`] : a.text ? [a.text, "You press send yourself."] : ["You press call yourself."], stamp: "Ready", buttons: [{ label: a.kind === "call" ? "Open the phone" : "Open", href }] });
        if (a.kind === "call") launch(href);
      });
      case "maps": return need("apps", () => void print({ said, title: `Map: ${a.place}`, stamp: "Ready", buttons: [{ label: "Open maps", href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a.place)}` }] }));
      case "allow": {
        const ok = await setRight(a.what, a.on);
        return void print({ said, title: a.on ? (ok ? "Allowed" : "Your device said no") : "Turned off", lines: [SWITCHES.find((s) => s[0] === a.what)![2]], stamp: ok || !a.on ? "Done" : "Ask" });
      }
      case "textsize":
        document.documentElement.dataset.size = a.size; try { localStorage.setItem("pref:size", a.size); } catch { /* private window */ }
        return void print({ said, title: a.size === "normal" ? "Text back to normal" : "Text made bigger", stamp: "Done" });
      case "motion":
        document.documentElement.dataset.still = a.on ? "0" : "1"; try { localStorage.setItem("pref:still", a.on ? "0" : "1"); } catch { /* private window */ }
        return void print({ said, title: a.on ? "Motion on" : "Motion stopped", stamp: "Done" });
      case "city": remember("earnos_city", a.city); router.refresh(); return void print({ said, title: `Your city is ${a.city}`, stamp: "Done" });
      case "trade": remember("earnos_trade", a.slug); router.refresh(); return void print({ said, title: `Set up for: ${a.name}`, stamp: "Done", buttons: [{ label: "Your page", href: `/business/${a.slug}` }] });
      case "device": {
        if (a.what === "photo") return need("apps", () => void print({ said, title: "Camera", stamp: "Ready", buttons: [{ label: "Take the photo", run: () => camera.current?.click() }] }));
        if (a.what === "location") return need("location", () => navigator.geolocation.getCurrentPosition(
          (p) => print({ said, title: "You are here", lines: [`${p.coords.latitude.toFixed(4)}, ${p.coords.longitude.toFixed(4)}`], stamp: "Ready", buttons: [{ label: "Open maps", href: `https://www.google.com/maps/search/?api=1&query=${p.coords.latitude},${p.coords.longitude}` }] }),
          () => print({ said, title: "The device could not say where you are", stamp: "Ask" })));
        if (a.what === "share") return void print({ said, title: "Share EarnOS", stamp: "Ready", buttons: [{ label: "Share", run: () => { const data = { title: "EarnOS", url: location.origin }; if (navigator.share) void navigator.share(data).catch(() => {}); else void navigator.clipboard.writeText(data.url).then(() => print({ said, title: "Link copied", stamp: "Done" })); } }] });
        if (a.what === "awake") {
          try { await (navigator as Navigator & { wakeLock: { request(t: "screen"): Promise<unknown> } }).wakeLock.request("screen"); return void print({ said, title: "The screen stays on while this page is open", stamp: "Done" }); }
          catch { return void print({ said, title: "This device will not let a page keep the screen on", stamp: "Ask" }); }
        }
        window.dispatchEvent(new Event("earnos:install"));
        return void print({ said, title: "Install EarnOS", lines: ["If no box appears: choose Install in the browser menu, or on iPhone press Share then Add to Home Screen."], stamp: "Ready" });
      }
      case "quote":
        keep("quote", { from: "", to: "", kind: "Quotation", tax: "0", discount: "0", note: "Valid for 15 days.", lines: [{ id, name: a.item, qty: String(a.qty), price: a.price ? String(a.price) : "" }] });
        return void print({ said, title: `Quotation: ${a.qty} × ${a.item}`, stamp: "Ready", buttons: [{ label: "Open quotation", href: "/tools/quote" }] });
      case "margin":
        keep("margin", { cost: String(a.cost), price: String(a.price), fixed: "", target: "30" });
        return void print({ said, title: `You keep ${money(a.price - a.cost)} on each`, lines: a.price ? [`Margin ${(((a.price - a.cost) / a.price) * 100).toFixed(1)}%`] : [], stamp: "Ready", buttons: [{ label: "Full sums", href: "/tools/margin" }] });
      case "alert": writeAlerts(withSearch(readAlerts(), a.q, "")); return void print({ said, title: `Watching “${a.q}” tenders`, stamp: "Done", buttons: [{ label: "Alerts", href: "/alerts" }] });
      case "go": router.push(a.href); return void print({ said, title: a.label, stamp: "Done" });
      case "search": return void print({ said, title: `Tenders for “${a.q}”`, stamp: "Ready", buttons: [{ label: "Show them", href: `/opportunities?q=${encodeURIComponent(a.q)}` }] });
      case "help": return void print({ said, title: "I can", lines: ["Keep your sales, costs, credit and stock", "Set reminders and message people who owe you", "Open calls, WhatsApp, email, maps and the camera", "Find tenders, price jobs and start quotations", "Change this site: text size, motion, your work and city", "Answer questions about your business"], stamp: "Ready" });
      case "ask": return ask(a.q, said);
    }
  }

  /** Questions, and sentences the plain rules could not turn into actions. */
  async function ask(question: string, said: string) {
    if (!signedIn) return void print({ said, title: "Sign in to ask questions", lines: ["Everything else works without an account."], stamp: "Ask", buttons: [{ label: "Sign in", href: "/earnos/login" }] });
    const slip = print({ said, title: "Thinking…", stamp: "Ready" });
    try {
      if (owner) {
        const body = new FormData();
        body.set("message", question);
        body.set("chat", chatRef.current);
        if (prefs.customPrompt.trim()) body.set("custom", prefs.customPrompt.trim());
        const r = (await (await fetch("/api/brain", { method: "POST", body })).json()) as {
          ok: boolean;
          message: string;
          chat?: number;
          turns?: { reply: { text: string; lines?: string[]; links?: { label: string; href: string }[]; actions?: { label: string; href: string }[] }; records?: { href: string; title: string }[] }[];
        };
        if (r.ok && r.chat !== undefined) chatRef.current = String(r.chat);
        const turns = r.turns ?? [];
        const last = turns.at(-1);
        const lines = turns.length
          ? turns.flatMap((t) => [t.reply.text, ...(t.reply.lines ?? [])]).map((l) => l.replace(/\*\*/g, "")).filter(Boolean)
          : [r.message];
        const buttons: Button[] = turns.length
          ? turns.flatMap((t) => [
              ...(t.reply.actions ?? []).map((a) => ({ label: a.label, href: a.href })),
              ...(t.records ?? []).slice(0, 4).map((rec) => ({ label: rec.title.slice(0, 48), href: rec.href })),
              ...(t.reply.links ?? []).map((l) => ({ label: l.label, href: l.href })),
            ])
          : (last?.reply.links ?? []).map((l) => ({ label: l.label, href: l.href }));
        return change(slip, { title: r.ok ? "Brain" : "Not now", lines, buttons, stamp: r.ok ? "Ready" : "Ask" });
      }
      const r = (await (await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question, plan: true, history: historyRef.current.slice(-8), custom: prefs.customPrompt.trim() }),
      })).json()) as { ok: boolean; text?: string; message?: string; commands?: string[] };
      if (r.ok && r.text) {
        historyRef.current = [...historyRef.current.slice(-6), { role: "user", text: question }, { role: "assistant", text: r.text }];
      }
      // what the AI suggests doing is only ever offered: nothing happens until the person presses it
      const offered = (r.commands ?? []).map((c) => ({ c, a: one(c) })).filter((x) => x.a && !["ask", "search", "allow"].includes(x.a.kind));
      change(slip, { title: r.ok ? "Brain" : "Not now", lines: [r.ok ? r.text!.replace(/\*\*/g, "") : (r.message ?? "That did not work.")], stamp: r.ok ? "Ready" : "Ask", buttons: offered.map(({ c }) => ({ label: `Do: ${c}`, run: () => void run(c) })) });
    } catch { change(slip, { title: "No connection just now", stamp: "Ask" }); }
  }

  const link = (token: string | null) => { keep("helper", token ?? ""); setLinked(!!token); };

  /** Has the helper do it. False means it is not something this computer has, so Brain carries on as usual. */
  async function onComputer(order: PcOrder, said: string): Promise<boolean> {
    const slip = print({ said, title: "Asking your computer…", lines: ["Look at your computer if it asks you to allow this."], stamp: "Ready" });
    const r = await askComputer(order, read<string>("helper", ""));
    if (r?.notFound) { setSlips((s) => s.filter((x) => x.id !== slip)); return false; }
    if (!r) change(slip, { title: "The helper is not running", lines: ["Open EarnOS Helper on your computer and say it again."], stamp: "Ask" });
    else {
      if (r.unpaired) link(null);
      change(slip, { title: r.text, lines: r.files?.map((f, i) => (order.action === "find_file" ? `${i + 1}. ${f}` : f)).concat(order.action === "find_file" && r.files.length ? ["Say “open file 1” to open one."] : []) ?? [], stamp: r.ok ? "Done" : "Ask" });
    }
    return true;
  }

  async function run(sentence: string) {
    const actions = parseAgent(sentence);
    if (!actions.length) return;
    setText("");
    // orders for the computer itself go to the helper, when this browser is paired with one
    const orders = /Windows/.test(navigator.userAgent) ? pcOrders(sentence) : null;
    if (orders && read<string>("helper", "")) {
      for (const o of orders) if (!(await onComputer(o.order, o.said))) for (const a of parseAgent(o.said)) await act(a, o.said);
      return;
    }
    if (orders && actions.every((a) => a.kind === "search" || a.kind === "ask")) return void print({ said: sentence, title: "Connect your computer first", lines: ["Download the helper, open it, and type its code under “My computer”."], stamp: "Ask", buttons: [{ label: "Download the helper", href: HELPER_FILE }] });
    // Signed-in people get the AI for anything that is not an explicit tender search (not just 6+ word sentences).
    const explicitSearch = /\b(?:tenders?|contracts?|rfp|rfq|procurement|ppra|world bank)\b/i.test(sentence);
    if (actions.length === 1 && actions[0].kind === "search" && signedIn && !explicitSearch) return ask(sentence, sentence);
    for (const a of actions) await act(a, sentence);
  }

  function talk() {
    type Speech = { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start(): void };
    const w = window as unknown as Record<string, (new () => Speech) | undefined>;
    const Listener = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Listener) return void print({ said: "Voice", title: "This browser cannot listen", lines: ["Type instead, or try Chrome."], stamp: "Ask" });
    const s = new Listener(); s.lang = "en-US"; setHearing(true);
    s.onresult = (e) => { void run(e.results[0][0].transcript); };
    s.onend = () => setHearing(false); s.onerror = () => setHearing(false);
    s.start();
  }

  const settings = (<>
        <h2>What Brain may do</h2>
        {SWITCHES.map(([key, name, what, Glyph]) => <label key={key} className="switch"><Glyph size={18} strokeWidth={1.5} aria-hidden="true" /><span><strong>{name}</strong><em>{what}</em></span><input type="checkbox" role="switch" checked={allowed[key]} onChange={(e) => void setRight(key, e.target.checked)} /></label>)}
        <ComputerLink linked={linked} onLink={link} />
        <p className="till-note"><Link href="/privacy#brain">What Brain and the helper can see</Link></p>
        <p className="till-note">For calls, messages and maps Brain opens your app and you press send. On a Windows computer the helper also opens apps and files. It never deletes anything.</p>
  </>);
  const receipts = (<>
          {(wide ? [...slips].reverse() : slips).map((s) => <article key={s.id} className="slip">
            <p className="slip-said">{s.said}</p>
            <h3>{s.title}</h3>
            {s.lines?.map((l, i) => <p key={i} className="slip-line">{l}</p>)}
            {(!!s.buttons?.length || s.undo) && <p className="slip-buttons">
              {s.buttons?.map((b) => (!b.href ? <button key={b.label} type="button" onClick={b.run}>{b.label}</button> : b.href.startsWith("/") ? <Link key={b.label} href={b.href}>{b.label}</Link> : <a key={b.label} href={b.href} target={b.href.startsWith("https:") ? "_blank" : undefined} rel="noopener noreferrer">{b.label}</a>))}
              {s.undo && <button type="button" onClick={() => { s.undo!(); change(s.id, { title: `Undone: ${s.title}`, undo: undefined, buttons: [] }); }}>Undo</button>}
            </p>}
            {s.said !== "Summary" && s.said !== "Reminder" && s.title !== "Thinking…" && <Stuck said={s.said} got={s.title} />}
            {s.stamp && <span className={`stamp st-${s.stamp.toLowerCase()}`}>{s.stamp}</span>}
          </article>)}
  </>);
  const clearChat = () => {
    setSlips([]);
    chatRef.current = "new";
    historyRef.current = [];
  };

  const bar = (
        <form className="slot" onSubmit={(e) => { e.preventDefault(); void run(text); }}>
          <button type="button" className="hold-mic" aria-pressed={hearing} aria-label="Speak" onClick={talk}><Mic size={22} strokeWidth={1.6} /></button>
          <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Tell Brain what to do" placeholder={hearing ? "Listening…" : "Tell Brain what to do"} autoComplete="off" enterKeyHint="go" />
          <BrainCustomize onClearChat={slips.length ? clearChat : undefined} />
          <button type="submit" aria-label="Do it" disabled={!text.trim()}><ArrowUp size={22} strokeWidth={1.8} /></button>
        </form>
  );
  const eye = (
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) print({ said: "Camera", title: "Photo taken", lines: [f.name], stamp: "Done", buttons: [{ label: "Save a copy", run: () => save(f, f.name) }] }); }} />
  );

  // on a wide screen everything is in view at once: the bar, the pictures, and the receipts beside them
  if (wide) return (
    <div className="desk">
      <BrainBackdrop />
      {bar}
      <div className="desk-grid">
        <section aria-label="Things Brain can do"><h1>What do you want to do?</h1><BrainActions computer={linked} small={false} onSay={(s) => void run(s)} /></section>
        <section className="desk-slips" aria-label="Receipts">
          <h2>Receipts</h2>
          <div role="log" aria-live="polite">
            {slips.length === 0 && <p className="desk-none">What Brain does for you appears here, each with an Undo.</p>}
            {receipts}
          </div>
        </section>
      </div>
      <details className="desk-set"><summary>Settings: what Brain may do, and my computer</summary><div>{settings}</div></details>
      {eye}
    </div>
  );
  return (
    <div className="till">
      <BrainBackdrop />
      <aside className="till-side">{settings}</aside>
      <section className="tape-side" aria-label="Brain">
        <div className="tape" role="log" aria-live="polite">
          {slips.length === 0 && <div className="tape-empty"><h1>What do you want to do?</h1><p>Press a picture. Or type or speak below.</p><BrainActions computer={linked} small={false} onSay={(s) => void run(s)} /></div>}
          {receipts}
          <div ref={end} />
        </div>
        {slips.length > 0 && <BrainActions computer={linked} small onSay={(s) => void run(s)} />}
        {bar}
        {eye}
      </section>
    </div>
  );
}
