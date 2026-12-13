/**
 * What the big bar on the homepage understands. Plain rules, no AI: the same words always do the same thing,
 * it works for everyone and costs nothing. Anything it does not recognise is a search (or, for the owner,
 * a question for Brain).
 */
import { withoutDevice } from "./apps";

export type Plan =
  | { kind: "sale" | "expense"; amount: number; note: string }
  | { kind: "gave" | "got"; amount: number; name: string }
  | { kind: "quote"; qty: number; item: string; price: number }
  | { kind: "margin"; cost: number; price: number }
  | { kind: "alert"; q: string }
  | { kind: "go"; href: string; label: string }
  | { kind: "ask"; q: string }
  | { kind: "search"; q: string };

const N = "(?:rs\\.?\\s*|pkr\\s*|\\$|£|€)?\\s*(\\d[\\d,]*(?:\\.\\d+)?)";
const num = (v: string) => Number(v.replace(/,/g, ""));
const re = (source: string) => new RegExp(`^${source}$`, "i");

const PLACES: [RegExp, string, string][] = [
  [re("(?:my )?(?:messages?|inbox)"), "/messages", "Open messages"],
  [re("(?:the )?news|headlines"), "/news", "Read the news"],
  [re("videos?|watch|feed"), "/feed", "Open the videos"],
  [re("(?:my )?(?:day ?book|khata|credit book)"), "/daybook", "Open the day book"],
  [re("tools?|calculators?"), "/tools", "Open the tools"],
  [re("(?:note ?pad|notes?)(?: app)?"), "/notes", "Open your notepad"],
  [re("saved(?: tenders)?"), "/saved", "Open saved tenders"],
  [re("fields?|industries|business(?:es)?"), "/business", "Open the fields"],
  [re("free(?: stuff)?|resources"), "/resources", "Open free stuff"],
];

export function parseCommand(text: string, canAsk = false): Plan | null {
  const t = text.trim().replace(/\s+/g, " ").slice(0, 300);
  if (!t) return null;
  let m: RegExpExecArray | null;

  // money first: credit given and repaid are checked before plain sales and costs
  if ((m = re(`sold ${N}(?: worth)?(?: of .+?)? to (.+?) on (?:credit|udhaar)`).exec(t))) return { kind: "gave", amount: num(m[1]), name: m[2] };
  if ((m = re(`(?:gave|lent) (.+?) ${N}(?: on)?(?: credit| udhaar)?`).exec(t))) return { kind: "gave", amount: num(m[2]), name: m[1] };
  if ((m = re(`(.+?) owes(?: me)? ${N}`).exec(t))) return { kind: "gave", amount: num(m[2]), name: m[1] };
  if ((m = re(`(?:got|received|collected) ${N} from (.+)`).exec(t))) return { kind: "got", amount: num(m[1]), name: m[2] };
  if ((m = re(`(?!i )(.+?) paid(?: me)? ${N}`).exec(t))) return { kind: "got", amount: num(m[2]), name: m[1] };
  if ((m = re(`(?:i )?(?:sold|sale)(?: of)? (?:(.+?) for )?${N}(?: (?:to|for) (.+))?`).exec(t))) return { kind: "sale", amount: num(m[2]), note: m[1] ?? m[3] ?? "" };
  if ((m = re(`(?:i )?(?:spent|paid|expense) ${N}(?: (?:on|for|to) (.+))?`).exec(t))) return { kind: "expense", amount: num(m[1]), note: m[2] ?? "" };

  if ((m = re(`(?:make |create )?(?:a )?(?:quote|quotation)(?: for)? (\\d+) (.+?)(?: (?:at|@) ${N}(?: each)?)?`).exec(t))) return { kind: "quote", qty: Number(m[1]), item: m[2], price: m[3] ? num(m[3]) : 0 };
  if ((m = new RegExp(`buy(?:ing)?(?: at)? ${N}.*?sell(?:ing)?(?: at)? ${N}$`, "i").exec(t))) return { kind: "margin", cost: num(m[1]), price: num(m[2]) };
  if ((m = re("(?:alert|notify|tell) me(?: about| for| when)? (.+)").exec(t))) return { kind: "alert", q: m[1].replace(/ tenders?$/i, "") };

  const place = withoutDevice(t).replace(/^(?:open|go to|show me|start|launch|show) (?:the |my |a )?/i, "");
  for (const [pattern, href, label] of PLACES) if (pattern.test(place)) return { kind: "go", href, label };
  // a signed-in person's questions, and the owner's requests, are answered rather than searched
  if (canAsk && (t.endsWith("?") || /^(how|what|why|which|should|can i|help me|explain|give me|ideas for)\b/i.test(t))) return { kind: "ask", q: t };
  if (canAsk && /^(remind|call|text|whatsapp|email|write|draft|what|how|who|why|make me|change|hide|show my|good morning|practise|my goal|i am|i have|remember|every|turn)\b/i.test(t)) return { kind: "ask", q: t };
  const q = t.replace(/^(?:find|search|show)(?: me)?(?: for)? /i, "").replace(/^tenders?(?: in| for| about)? /i, "").replace(/ tenders?$/i, "");
  return { kind: "search", q: q || t };
}
