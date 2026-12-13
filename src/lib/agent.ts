/**
 * What Brain can do for anyone. Plain rules turn a sentence into actions on this site and on the person's own
 * device, so it works without AI, costs nothing and never surprises. A sentence may hold several actions.
 * A website cannot control other apps: for calls, messages and maps it opens them, and the person presses send.
 */
import { parseCommand, type Plan } from "./command";
import { TRADES } from "./trades";
import { openApp, type DeviceApp } from "./apps";


export type Permission = "records" | "apps" | "notify" | "location";
export type Action =
  | Plan
  | { kind: "today" } | { kind: "summary" } | { kind: "owes" } | { kind: "low" } | { kind: "help" }
  | { kind: "nudge"; name: string }
  | { kind: "open"; app: DeviceApp }
  | { kind: "note"; text: string }
  | { kind: "stock"; item: string; qty: number; buy: number; sell: number }
  | { kind: "reminder"; what: string; at: number }
  | { kind: "call" | "sms" | "whatsapp" | "email"; to: string; text: string }
  | { kind: "maps"; place: string }
  | { kind: "device"; what: "photo" | "location" | "share" | "awake" | "install" }
  | { kind: "allow"; what: Permission; on: boolean }
  | { kind: "textsize"; size: "normal" | "large" | "larger" }
  | { kind: "motion"; on: boolean }
  | { kind: "city"; city: string }
  | { kind: "trade"; slug: string; name: string };

const re = (source: string) => new RegExp(`^${source}$`, "i");
const num = (v: string) => Number(v.replace(/,/g, ""));
const WHAT: Record<string, Permission> = { records: "records", "my records": "records", apps: "apps", "phone apps": "apps", calls: "apps", messages: "apps", notifications: "notify", notification: "notify", location: "location", "my location": "location" };

/** "in 10 minutes", "at 5pm", "tomorrow at 9:30" — and what is left of the sentence. */
export function when(text: string, now: Date): { at: number; rest: string } | null {
  let m: RegExpExecArray | null;
  if ((m = /\s*\bin (\d+) ?(minute|min|hour|hr|day)s?\b/i.exec(text))) {
    const unit = /^h/i.test(m[2]) ? 3_600_000 : /^d/i.test(m[2]) ? 86_400_000 : 60_000;
    return { at: now.getTime() + Number(m[1]) * unit, rest: text.replace(m[0], "").trim() };
  }
  const tomorrow = /\s*\btomorrow\b/i.exec(text), clock = /\s*\bat (\d{1,2})(?::(\d{2}))? ?(am|pm)?\b/i.exec(text);
  if (!tomorrow && !clock) return null;
  const at = new Date(now);
  if (clock) { let h = Number(clock[1]) % 24; if (/pm/i.test(clock[3] ?? "") && h < 12) h += 12; if (/am/i.test(clock[3] ?? "") && h === 12) h = 0; at.setHours(h, Number(clock[2] ?? 0), 0, 0); }
  else at.setHours(9, 0, 0, 0);
  if (tomorrow) at.setDate(at.getDate() + 1);
  else if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1);
  let rest = text;
  for (const found of [tomorrow, clock]) if (found) rest = rest.replace(found[0], "");
  return { at: at.getTime(), rest: rest.trim() };
}

export function one(text: string, now = new Date()): Action | null {
  const t = text.trim().replace(/\s+/g, " ").replace(/^(?:please|can you|could you|hey brain|brain)[, ]+/i, "").replace(/[.!]+$/, "").slice(0, 300);
  if (!t) return null;
  let m: RegExpExecArray | null;
  if (re("(?:what can you do|help|commands)\\??").test(t)) return { kind: "help" };
  if ((m = re("(?:take a note|make a note|note down|write down|note)(?: that| saying|:)? (.+)").exec(t))) return { kind: "note", text: m[1] };
  const app = openApp(t);
  if (app) return { kind: "open", app };
  if (re("(?:(?:show me |give me )?(?:my |the )?(?:end of (?:the )?day|daily|day) summary|sum up (?:my |the )?day|close (?:my |the )?day)").test(t)) return { kind: "summary" };
  if (re("(?:how much (?:did|have) i (?:sell|sold|earn|earned|make|made)(?: today)?|today'?s? (?:sales|total)|my day)\\??").test(t)) return { kind: "today" };
  if (re("who owes(?: me)?(?: money)?\\??").test(t)) return { kind: "owes" };
  if (re("(?:what(?:'s| is) (?:running )?low|low stock|reorder list|what should i reorder)\\??").test(t)) return { kind: "low" };
  if ((m = re("remind (?!me\\b)(.+?) (?:to pay|about (?:the )?money|for payment)").exec(t))) return { kind: "nudge", name: m[1] };
  if ((m = re("remind me (?:to |about )?(.+)").exec(t))) { const w = when(m[1], now); return { kind: "reminder", what: (w?.rest ?? m[1]).replace(/^to /i, ""), at: w?.at ?? now.getTime() + 3_600_000 }; }
  if ((m = re("add (\\d[\\d,]*) (.+?) (?:at|buy|cost) (\\d[\\d,.]*)(?:,? ?sell(?:ing)?(?: at)? (\\d[\\d,.]*))? ?(?:to stock)?").exec(t))) return { kind: "stock", item: m[2], qty: num(m[1]), buy: num(m[3]), sell: m[4] ? num(m[4]) : num(m[3]) };

  if ((m = re("(?:call|ring|phone) (\\+?[\\d ()-]{6,20})").exec(t))) return { kind: "call", to: m[1].trim(), text: "" };
  if ((m = re("(whatsapp|text|sms) (\\+?[\\d ()-]{6,20}?)(?: (?:saying |that )?(.+))?").exec(t))) return { kind: /whats/i.test(m[1]) ? "whatsapp" : "sms", to: m[2].trim(), text: m[3] ?? "" };
  if ((m = re("email (\\S+@\\S+\\.\\S+)(?: (?:saying |that )?(.+))?").exec(t))) return { kind: "email", to: m[1], text: m[2] ?? "" };
  // a name: the number is looked up in the day book when the action is done
  if ((m = new RegExp("^(?:call|ring|phone) (?!me\\b)([\\p{L}][\\p{L} .'-]{1,30})$", "iu").exec(t))) return { kind: "call", to: m[1].trim(), text: "" };
  if ((m = re("(?:directions|navigate|take me) to (.+)").exec(t)) || (m = re("(?:map of|where is) (.+?)\\??").exec(t))) return { kind: "maps", place: m[1] };

  if (re("(?:take|open) (?:a )?(?:photo|picture|camera)").test(t)) return { kind: "device", what: "photo" };
  if (re("(?:where am i|my location)\\??").test(t)) return { kind: "device", what: "location" };
  if (re("share(?: this| the site| earnos)?").test(t)) return { kind: "device", what: "share" };
  if (re("keep (?:the |my )?screen on").test(t)) return { kind: "device", what: "awake" };
  if (re("install(?: the| this)?(?: app| earnos| brain)?").test(t)) return { kind: "device", what: "install" };

  if ((m = re("(allow|enable|turn on|disallow|block|disable|turn off|stop) (records|my records|apps|phone apps|calls|messages|notifications?|location|my location)").exec(t))) return { kind: "allow", what: WHAT[m[2].toLowerCase()], on: /^(allow|enable|turn on)$/i.test(m[1]) };
  if ((m = re("(?:make (?:the )?)?(?:text|font|writing) (bigger|larger|huge|very big|smaller|normal)").exec(t)) || (m = re("(bigger|larger|smaller) (?:text|font)").exec(t))) return { kind: "textsize", size: /smaller|normal/i.test(m[1]) ? "normal" : /huge|very big/i.test(m[1]) ? "larger" : "large" };
  if ((m = re("(stop|pause|turn off|start|turn on) (?:the )?(?:motion|animations?|moving things)").exec(t))) return { kind: "motion", on: /start|turn on/i.test(m[1]) };
  if ((m = re("(?:set|change) my city to (.+)").exec(t)) || (m = re("i (?:live|am) in (.+)").exec(t))) return { kind: "city", city: m[1].slice(0, 60) };
  if ((m = re("i(?:'m| am) an? (.+)").exec(t))) {
    const said = m[1].toLowerCase();
    const trade = TRADES.find((x) => x.name.toLowerCase().includes(said) || x.also?.some((a) => said.includes(a)) || said.includes(x.slug.replace("-", " ")));
    if (trade) return { kind: "trade", slug: trade.slug, name: trade.name };
  }
  return parseCommand(t, true);
}

const plain = (a: Action | null) => !a || a.kind === "search" || a.kind === "ask";

/** "sold 500 to Ali, then remind me to call him tomorrow" becomes two actions. */
export function parseAgent(text: string, now = new Date()): Action[] {
  const pieces = text.split(/\s*(?:;|\n|,? and then |,? then |, and )\s*/i).filter((p) => p.trim());
  const out: Action[] = [];
  for (const piece of pieces) {
    // a single "and" splits only when both sides are clearly things to do
    const halves = piece.split(/ and /i);
    const each = halves.map((h) => one(h, now));
    if (halves.length > 1 && each.every((a) => !plain(a))) out.push(...(each as Action[]));
    else { const a = one(piece, now); if (a) out.push(a); }
  }
  return out.slice(0, 8);
}
