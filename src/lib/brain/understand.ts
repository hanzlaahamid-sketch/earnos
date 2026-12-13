import { openApp, wantsNotes } from "../apps.ts";
import { FIELDS, type FieldId } from "../sources/osm.ts";
import { findTrade } from "../trades.ts";

/** What the brain is able to do. Nothing here sends a message, publishes or deletes your records. */
export const TOOLS = ["find_jobs", "find_leads", "find_content", "tenders", "traffic", "today", "save_leads", "draft", "remind", "money", "routine_add", "routine_list", "routine_stop", "check_ai", "remember", "recall", "forget", "write_post", "bid", "status", "set", "theme", "publish_post", "write_blog", "site", "list_posts", "unpublish_post", "delete_post", "review", "upload", "share", "connectors", "image", "trade", "radar", "margin", "fit", "earnings", "whom", "contact", "phone", "goal", "plan", "coach", "coach_stop", "whatif", "price", "fix_memory", "help"] as const;
export type Tool = (typeof TOOLS)[number];
export interface Intent { tool: Tool; query: string; field?: FieldId; city?: string; amount?: number; kind?: "received" | "expected" | "cost"; date?: string; id?: number }

const FILLER = new Set("a an the find get search look for from me my on in to of and or with please can you i want need add link links here post put show some new any freelancer freelance jobs job gigs gig work content picture pictures image images photo photos free copyright copyrighted private not that is which are public domain create make ways way traffic visitors site website bring could would should hunt down paid pay that this those them company companies some someone earn money online".split(" "));
const keywords = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}+#. ]+/gu, " ").split(/\s+/).filter((w) => w && !FILLER.has(w)).join(" ").slice(0, 80).trim();

const FIELD_WORDS: Record<FieldId, RegExp> = { dentist: /dentist|dental/, clinic: /clinic|doctor|hospital|pharmac/, restaurant: /restaurant|cafe|café|food/, school: /school|college|academy/, hotel: /hotel|guest ?house/, salon: /salon|beauty|barber/, gym: /\bgym|fitness/, realestate: /real ?estate|propert|estate agent/, builders: /construction|builder|hardware|architect|contractors?\b/, shops: /\bshops?\b|retail|store/, auto: /\bcars?\b|workshop|mechanic|motor/, offices: /lawyer|accountants?\b|accounting|\bit firms?\b|consultant|companies/ };

const iso = (d: Date) => d.toISOString().slice(0, 10);
function when(t: string, now: Date): string | undefined {
  const exact = /\b(\d{4}-\d{2}-\d{2})\b/.exec(t)?.[1];
  if (exact) return exact;
  const inDays = /\bin (\d{1,3}) days?\b/.exec(t)?.[1];
  const days = inDays ? Number(inDays) : /\btomorrow\b/.test(t) ? 1 : /\bnext week\b/.test(t) ? 7 : /\btoday\b/.test(t) ? 0 : undefined;
  return days === undefined ? undefined : iso(new Date(now.getTime() + days * 86_400_000));
}

/** Plain keyword understanding. Works with no AI and no internet. */
export function understand(command: string, now = new Date()): Intent {
  // everyday ways of saying "find", whatever kind of English it is
  const t = command.toLowerCase().trim().replace(/[.!]+$/, "").replace(/^(?:yo |ay |hey |howdy |y'?all |aight |bruh )+/, "")
    .replace(/\b(?:gimme|lemme (?:get|see)|hook me up with|round (?:me )?up|rustle (?:me )?up|pull up|holla at me with|i'?m (?:lookin['g]?|looking) for|i'?m tryna (?:find|get))\b/g, "find");
  const city = /\bin ([a-z][a-z .'-]{2,30}?)(?: (?:without|with|that|for|who|and)\b|[,.!?]|$)/.exec(t)?.[1]?.trim();
  const field = (Object.keys(FIELDS) as FieldId[]).find((f) => FIELD_WORDS[f].test(t));

  const keep = /^(?:please )?(?:remember|note|keep (?:this |that |it )?in mind)(?: that)?[:,]? (.+)$/i.exec(command.trim().replace(/[.!]+$/, ""));
  if (keep && !/^(?:to )?(?:call|message|follow)/i.test(keep[1])) return { tool: "remember", query: keep[1].slice(0, 200) };
  if (/what do you (?:remember|know about me)|show (?:my )?(?:memory|memories)/.test(t)) return { tool: "recall", query: "" };
  const drop = /\bforget (?:memory |fact )?(\d+)/.exec(t);
  if (drop) return { tool: "forget", query: "", id: Number(drop[1]) };
  // "i am a kiryana shopkeeper" sets what the owner does; long sentences are left to the AI
  const who = /^(?:i am|i'm|im|my business is|i run|i have|i sell)(?: a| an)? ((?:[a-z-]+ ?){1,4})$/.exec(t);
  const trade = who && findTrade(who[1]);
  if (trade) return { tool: "trade", query: trade.slug };
  if (/\b(?:in demand|market (?:trends?|radar)|trending|what(?:'s| is) selling)\b/.test(t)) return { tool: "radar", query: "" };
  if (/\b(?:what (?:should|can) i (?:bid|apply) (?:on|for)|best (?:tenders|opportunities|matches|fits)|tenders for me|what suits me)\b/.test(t)) return { tool: "fit", query: "" };
  const sums = /\b(?:margin|markup|profit)\b/.test(t) ? t.replace(/,/g, "").match(/\d+(?:\.\d+)?/g) : null;
  if (sums && sums.length === 2) return { tool: "margin", query: "", amount: Number(sums[0]), city: sums[1] };

  if (/^good (?:morning|afternoon|evening)\b|^(?:brief me|morning brief)/.test(t)) return { tool: "today", query: "" };
  const goal = /^(?:my )?(?:goal|target) (?:is|for this month is) (?:rs\.? |pkr )?([\d,]+)(?: .*)?$|^i (?:want|need) to (?:earn|make) (?:rs\.? |pkr )?([\d,]+)(?: this month| a month| monthly)?$/.exec(t);
  if (goal) return { tool: "goal", query: "amount", amount: Number((goal[1] ?? goal[2]).replace(/,/g, "")) };
  const hours = /^i (?:have|can (?:give|work)) (\d{1,2}) hours? (?:a|per) day$/.exec(t);
  if (hours) return { tool: "goal", query: "hours", amount: Number(hours[1]) };
  if (/\b(?:make|give|show)(?: me)? (?:a |my )?(?:earning |money )?plan\b|\bhow (?:do|can) i (?:reach|hit) my (?:goal|target)\b|^my plan$/.test(t)) return { tool: "plan", query: "" };
  if (/^(?:please )?(?:stop|end|finish) (?:the )?practi[cs]e$/.test(t)) return { tool: "coach_stop", query: "" };
  const coach = /^(?:please )?(?:(?:let'?s )?practi[cs]e|role ?play)(?: a)?(?: negotiation| selling| a sales call| bargaining)?(?: with me)?(?: about| for| on)? *(.*)$/.exec(t);
  if (coach) return { tool: "coach", query: coach[1].slice(0, 200) || "my price" };
  if (/^what if\b/.test(t)) return { tool: "whatif", query: command.slice(0, 300) };
  if (/^(?:please )?(?:price|quote) (?:a |this |the )?job\b/.test(t)) return { tool: "price", query: command.slice(0, 300) };
  const fix = /^(?:change|correct|update) memory (\d+) to (.+)$/.exec(command.trim().replace(/[.!]+$/, ""));
  if (fix) return { tool: "fix_memory", query: fix[2].slice(0, 200), id: Number(fix[1]) };

  // "open the call app": the device's own app, not a question for the AI
  if (wantsNotes(command)) return { tool: "phone", query: "notepad", city: "notes|" };
  const app = openApp(command);
  if (app) return { tool: "phone", query: app, city: "app|" };

  // "call Ali", "text Sana that I am late": prepared here, pressed by the owner
  const urdu = /^(.+?) ko (call|phone|message|msg) (?:karo|kro|kar do|lagao)$/.exec(t);
  if (urdu) return { tool: "phone", query: urdu[1].slice(0, 80), city: urdu[2].startsWith("m") ? "sms|" : "call|" };
  const order = /^(?:please |can you )?(call|phone|ring|dial|text|sms|message|whatsapp|email|directions to|navigate to) (?:up )?(?!list\b|result)(.+?)(?:(?: saying| that| and say|:) (.+))?$/i.exec(command.trim().replace(/[.!]+$/, ""));
  if (order && !/^(?:me|us|them|these|those|my )\b/i.test(order[2])) {
    const verb = order[1].toLowerCase();
    const kind = /^(call|phone|ring|dial)$/.test(verb) ? "call" : verb === "whatsapp" ? "whatsapp" : verb === "email" ? "email" : /^(directions|navigate)/.test(verb) ? "maps" : "sms";
    return { tool: "phone", query: order[2].slice(0, 80), city: `${kind}|${(order[3] ?? "").slice(0, 400)}` };
  }

  // questions about the owner's own records are answered here, without any AI
  if (/\b(?:how much (?:did|have) i (?:earn|make|made|earned|received)|my (?:earnings|income)|money (?:summary|report)|did i make a profit)\b/.test(t)) return { tool: "earnings", query: /\bmonth\b/.test(t) ? "month" : "" };
  if (/\bwho (?:should|do) i (?:call|ring|phone|follow ?up(?: with)?|contact)\b|\bwho is waiting\b/.test(t)) return { tool: "whom", query: "" };
  const person = /^(?:please )?(?:find|show|search)(?: my)? contacts? (?:for |named |called )?(.+)$|^what(?:'s| is) (.+?)(?:'s| ki)? (?:phone )?number$/.exec(t);
  if (person) return { tool: "contact", query: (person[1] ?? person[2]).slice(0, 80) };

  const post = /^(?:please )?(?:write|draft|make|create) (?:me )?(?:a |an )?post(?: about| on| for)? (.+)$/.exec(t);
  if (post) return { tool: "write_post", query: post[1].slice(0, 200) };

  const raw = command.trim().replace(/[.!]+$/, "");
  const remove = /^(?:please )?(?:delete|remove) (?:post|blog|draft) (\d+)$/.exec(t);
  if (remove) return { tool: "delete_post", query: "", id: Number(remove[1]) };
  const hide = /^(?:please )?(?:unpublish|hide) (?:post|blog|article) (\d+)$/.exec(t);
  if (hide) return { tool: "unpublish_post", query: "", id: Number(hide[1]) };
  if (/^(?:show|list)(?: me)?(?: all)?(?: my)? (?:posts|blogs|blog posts|articles)$/.test(t)) return { tool: "list_posts", query: "" };
  const blog = /^(?:please )?(?:write|draft|make|create) (?:me )?(?:a |an )?(?:blog(?: post)?|article)(?: about| on| for)? (.+)$/.exec(t);
  if (blog) return { tool: "write_blog", query: blog[1].slice(0, 200) };
  const section = /^(?:please )?(hide|show)(?: the)? (closing soon|cities|how it works|photo)(?: section)?$/.exec(t);
  if (section) return { tool: "site", query: section[1], city: section[2] };
  const accent = /^(?:please )?(?:change|set|make)(?: the)?(?: website| site)? accent(?: colou?r)?(?: to)? (purple|green|red|blue|orange|pink|teal|default)$/.exec(t);
  if (accent) return { tool: "site", query: "accent", city: accent[1] };
  if (/^(?:please )?undo(?: the)?(?: last)?(?: website| site)? change$/.test(t)) return { tool: "site", query: "undo" };
  const words = /^(?:change|set|update|make) (?:the )?(?:home ?page |website |site )?(headline|title|heading|subtitle|tagline|announcement|banner)(?: to| say| saying|:)? (.+)$/i.exec(raw);
  if (words) return { tool: "site", query: /announce|banner/i.test(words[1]) ? "announcement" : /sub|tag/i.test(words[1]) ? "subtitle" : "title", city: words[2].slice(0, 200) };
  if (/^(?:remove|clear|turn off) (?:the )?(?:announcement|banner)$/.test(t)) return { tool: "site", query: "announcement", city: "" };
  if (/\b(?:features?|defects?|bugs?|weaknesses|limitations|improvements?)\b|what can (?:you|this|it|the (?:app|website|site)) do|review (?:my |the |this )?(?:app|website|site)|how can (?:i|we) improve/.test(t) && !/^(?:write|draft|make|create)\b/.test(t)) return { tool: "review", query: command.trim().slice(0, 200) };
  // a new picture made by AI, as opposed to finding or uploading an existing one
  const draw = /^(?:please )?(?:(?:generate|create|make|design) (?:me )?(?:a |an )?(?:ai )?(?:image|picture|photo|art|logo|poster|illustration)(?: of| for| showing)?|draw(?: me)?) (.+)$/i.exec(raw);
  if (draw) return { tool: "image", query: draw[1].slice(0, 300) };
  // "upload photos of minarets" means find free ones; "can you upload a video" means attach your own.
  if (/\b(?:upload|attach)\b|\bpost (?:a |my |some |the )?(?:photos?|pictures?|videos?|images?|pics?)\b/.test(t) && /\b(?:photos?|pictures?|videos?|images?|pics?|clips?|files?|it|this)\b/.test(t)) {
    const video = /\b(?:videos?|clips?)\b/.test(t);
    const topic = /\b(?:photos?|pictures?|images?|pics?) of (.+?)(?: here| there| on (?:the |my )?(?:site|website))?$/.exec(t)?.[1];
    return !video && topic ? { tool: "find_content", query: topic.slice(0, 80) } : { tool: "upload", query: video ? "video" : "photo" };
  }
  if (/^(?:show |list |open )?(?:my )?connectors?$|\bconnect (?:to )?(?:telegram|discord|wordpress|another website|other websites?)\b/.test(t)) return { tool: "connectors", query: "" };
  const share = /^(?:please )?(?:share|send|cross ?post) (?:the )?(?:(latest) )?(?:post|blog|article)(?: (\d+))? (?:to|on) (telegram|discord|wordpress|webhook|zapier)$/.exec(t);
  if (share) return { tool: "share", query: share[3] === "zapier" ? "webhook" : share[3], id: share[2] ? Number(share[2]) : undefined };
  const publish = /^(?:please )?publish (?:post|draft)(?: (\d+))?$/.exec(t);
  if (publish) return { tool: "publish_post", query: "", id: publish[1] ? Number(publish[1]) : undefined };
  const theme = /\b(night|dark|day|light|sunset|dawn|auto|sun)\b[ -]?(?:theme|mode|colou?rs?)\b|\b(?:theme|mode)\b.*\b(night|dark|day|light|sunset|dawn|auto|sun)\b/.exec(t);
  if (theme) { const w = theme[1] ?? theme[2]; return { tool: "theme", query: w === "dark" ? "night" : w === "light" ? "day" : w === "sun" ? "auto" : w }; }
  const name = /^my name is (.+)$/i.exec(raw);
  if (name) return { tool: "set", query: "myName", city: name[1].slice(0, 80) };
  const offer = /^(?:i offer|my service is|i provide) (.+)$/i.exec(raw);
  if (offer) return { tool: "set", query: "offer", city: offer[1].slice(0, 200) };
  const country = /^(?:set (?:my )?country (?:to )?|my country is )([a-z]{2})$/.exec(t);
  if (country) return { tool: "set", query: "country", city: country[1].toUpperCase() };
  const auto = /\bturn (on|off)\b.*\b(?:auto|checking)|\b(start|stop) (?:automatic|auto) check/.exec(t);
  if (auto) return { tool: "set", query: "autoRefresh", city: auto[1] === "on" || auto[2] === "start" ? "on" : "off" };
  const only = /^(?:only keep|only show me|keep only) (.+?) jobs$/.exec(t);
  if (only) return { tool: "set", query: "keywords", city: only[1].slice(0, 200) };
  const bid = /\b(?:bid|bids|proposal|proposals|apply)\b/.test(t);
  if (bid) return { tool: "bid", query: keywords(t.replace(/\b(bids?|proposals?|apply|applications?|write|draft|prepare|best|these|those)\b/g, " ")) };
  if (/^(?:please )?(?:check|status of|how (?:is|are)|show status)\b/.test(t) && !/\bai\b/.test(t)) return { tool: "status", query: t };

  const every = /^(?:every|each) (?:morning|day)[, ]+(.+)$|^(.+?) (?:every|each) (?:morning|day)$/.exec(t);
  if (every) return { tool: "routine_add", query: (every[1] ?? every[2]).trim() };
  const stop = /\b(?:stop|cancel|remove) routine (\d+)/.exec(t);
  if (stop) return { tool: "routine_stop", query: "", id: Number(stop[1]) };
  if (/\broutines?\b/.test(t)) return { tool: "routine_list", query: "" };
  if (/\b(?:check|test)\b.*\bai\b/.test(t)) return { tool: "check_ai", query: "" };

  const amount = /(?:rs\.?|pkr|usd|\$)?\s?(\d[\d,]*(?:\.\d+)?)/.exec(t)?.[1];
  const kind = /\b(received|got paid|earned|got)\b/.test(t) ? "received" : /\b(spent|paid for|cost)\b/.test(t) ? "cost" : /\bexpect(?:ing|ed)?\b/.test(t) ? "expected" : undefined;
  if (amount && kind) return { tool: "money", query: command.trim().slice(0, 200), amount: Number(amount.replace(/,/g, "")), kind };

  if (/\bremind me\b|\bfollow ?up with\b/.test(t)) {
    const name = /(?:call|message|text|email|follow ?up with|remind me about) (.+?)(?= tomorrow| today| next week| in \d+ days?| on \d{4}|$)/.exec(t)?.[1] ?? "";
    return { tool: "remind", query: name.trim(), date: when(t, now) ?? iso(new Date(now.getTime() + 86_400_000)) };
  }
  if (/\b(?:write|draft|prepare)\b.*\b(?:messages?|outreach)\b/.test(t)) return { tool: "draft", query: "" };
  if (/\b(?:add|save)\b.*\b(?:them|these|those)\b|\b(?:add|save)\b.*\bcall list\b/.test(t)) return { tool: "save_leads", query: "" };
  if (/what (?:should|do) i (?:do|have)|\bbriefing\b|\bmy day\b|^today$|what.?s (?:up|new|next)/.test(t)) return { tool: "today", query: "" };

  if (/traffic|visitors|promot|\bseo\b|marketing|audience|grow/.test(t)) return { tool: "traffic", query: keywords(t) };
  if (/content|picture|image|photo|post\b/.test(t) && !/\bjobs?\b/.test(t)) return { tool: "find_content", query: keywords(t) };
  if (/tender|contract(?!or)/.test(t)) return { tool: "tenders", query: keywords(t) };
  if (/\bjobs?\b|freelanc|\bgigs?\b|\bwork\b|projects?/.test(t)) return { tool: "find_jobs", query: keywords(t) };
  if (field && (/\b(?:leads?|find|search|get|show|list|call|business(?:es)?|clients?|customers?|dhundo)\b/.test(t) || (city && t.split(/\s+/).length <= 6))) return { tool: "find_leads", query: "", field, city };
  return { tool: "help", query: "" };
}

/** Short and starting like an order. Only these are carried out when the AI cannot be reached. */
export const plainOrder = (command: string) => command.trim().split(/\s+/).length <= 12 && /^(?:please )?(?:good morning|my goal|my target|i want to earn|i need to earn|make me a plan|my plan|practise|practice|what if|price a job|quote a job|correct memory|call|phone|ring|dial|text|sms|message|whatsapp|email|directions|navigate|find|gimme|lemme|round up|rustle up|pull up|hook me up|show|get|search|list|draw|generate|design|write|draft|make|create|remind|check|add|save|use|hide|unpublish|publish|delete|remove|change|set|undo|remember|forget|keep|every|stop|turn|share|post|upload|what should i do|what do you remember|i (?:received|spent|expect|offer)|my name is|my country is)\b/i.test(command.trim());

/** "find dentists in Lahore and add them to my call list" is two steps. At most four. */
export const steps = (command: string) => command.split(/\s*(?:;|\bthen\b|\band (?=(?:add|save) (?:them|these|those)\b|(?:write|draft) |remind ))\s*/i).map((s) => s.trim()).filter(Boolean).slice(0, 4);

/** An AI may only rephrase the command into steps this app already understands; anything else is dropped. */
export function acceptSteps(raw: unknown): string[] {
  const list = (raw as { steps?: unknown } | null)?.steps;
  return Array.isArray(list) ? list.filter((s): s is string => typeof s === "string" && s.length < 200 && !["help", "publish_post", "delete_post", "share"].includes(understand(s).tool)).slice(0, 4) : [];
}
