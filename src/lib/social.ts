/**
 * The business feed. Videos come from the free feed YouTube publishes for every channel and play in
 * YouTube's own player, so nothing is copied or re-uploaded. Only channels chosen here appear.
 */
import { NO_PREFS, type Added, type Prefs } from "./prefs.ts";

export interface Video { id: string; title: string; channel: string; channelId: string; published: string; short: boolean; views: number }

/** `home` marks a creator shown only to visitors in that country; everything else is English for everyone. */
interface Channel { id: string; name: string; trades: string[] | "all"; only?: RegExp; home?: string }
const BUSINESS = /business|startup|paisa|karobar|earn|sell|market|shop|idea|freelanc|client|profit|invest|price|customer|dukan/i;

export const CHANNELS: Channel[] = [
  // American creators on building and running a business, shown for every kind of work
  { id: "UC5fI3kxC-ewZ6ZXEYgznM7g", name: "Codie Sanchez", trades: "all" },
  { id: "UCyaN6mg5u8Cjy2ZI4ikWaug", name: "My First Million", trades: "all" },
  { id: "UCF2v8v8te3_u4xhIQ8tGy1g", name: "Noah Kagan", trades: "all" },
  { id: "UCUyDOdBWhC1MCxEjC46d-zw", name: "Alex Hormozi", trades: ["cold-outreach", "consultant", "marketing", "manufacturer", "health", "transport", "freelancer", "education"] },
  { id: "UCxCcu9pet4dljrBLf8R5nwA", name: "Leila Hormozi", trades: ["consultant", "cold-outreach", "manufacturer", "health", "education"] },
  { id: "UCA-mWX9CvCTVFWRMb9bKc9w", name: "Dan Martell", trades: ["it-services", "consultant", "marketing", "freelancer"] },
  { id: "UCIv38OrggTu3vNkCAo96-CQ", name: "Shopify", trades: ["shopkeeper", "trader", "manufacturer", "freelancer", "marketing"] },
  { id: "UCwVXWIlRuw0SlMHhAyfQu0A", name: "The Retail Doctor", trades: ["shopkeeper", "trader"] },
  { id: "UC32FqN3ArzlvDnZvMmtUitA", name: "MyWifeQuitHerJob", trades: ["shopkeeper", "trader"] },
  { id: "UC-b3c7kxa5vU-bnmaROgvog", name: "The Futur", trades: ["freelancer", "consultant", "it-services", "marketing"] },
  { id: "UCl-Zrl0QhF66lu1aGXaTbfw", name: "Neil Patel", trades: ["marketing", "it-services", "freelancer"] },
  { id: "UCctXZhXmG-kf3tlIXgVZUlw", name: "GaryVee", trades: ["cold-outreach", "marketing"] },
  { id: "UCdlNK1xcy-Sn8liq7feNxWw", name: "Grant Cardone", trades: ["cold-outreach", "real-estate"] },
  { id: "UCzr30osBdTmuFUS8IfXtXmg", name: "Essential Craftsman", trades: ["contractor"] },
  { id: "UCFCTrfb1JUJjs3Im8OZDtBw", name: "Matt Risinger", trades: ["contractor", "manufacturer"] },
  { id: "UC3ZAfS1Z3J_Itfy7Rp745cg", name: "Tom Ferry", trades: ["real-estate"] },
  { id: "UCG98giOsUxIlXV0rNUhxLew", name: "Ryan Serhant", trades: ["real-estate"] },
  { id: "UCV6KDgJskWaEckne5aPA0aQ", name: "Graham Stephan", trades: ["real-estate"] },
  { id: "UCJV7Qy0bakHCGnsx4tK7iaw", name: "The Restaurant Boss", trades: ["restaurant"] },
  { id: "UCp0rRUsMDlJ1meYAQ6_37Dw", name: "Millennial Farmer", trades: ["agriculture"] },
  { id: "UCWv7vMbMWH4-V0ZXdmDpPBA", name: "Programming with Mosh", trades: ["it-services", "freelancer", "education"] },
  { id: "UC8butISFwT-Wl7EV0hUK0BQ", name: "freeCodeCamp", trades: ["it-services", "education"] },
  { id: "UCsBjURrPoezykLs9EqgamOA", name: "Fireship", trades: ["it-services", "freelancer"] },
  { id: "UCQ4FNww3XoNgqIlkBqEAVCg", name: "Iman Gadzhi", trades: ["marketing", "freelancer", "it-services", "cold-outreach", "consultant"] },
  { id: "UCoOae5nYA7VqaXzerajD0lg", name: "Ali Abdaal", trades: ["freelancer", "consultant", "education"] },
  { id: "UCUMZ7gohGI9HcU9VNsr2FJQ", name: "Bloomberg Originals", trades: ["trader", "consultant", "real-estate", "manufacturer"] },
  // from Pakistan, for visitors there
  { id: "UCM5QNdoIefx6eumjPk8ZTMw", name: "Azad Chaiwala", trades: "all", only: BUSINESS, home: "PK" },
  { id: "UCw3jwyEmeiRdkS22sOjMsSA", name: "Hisham Sarwar", trades: ["freelancer", "it-services", "education", "consultant", "marketing"], only: BUSINESS, home: "PK" },
];

/** Places to talk, opened on Reddit itself: Reddit refuses to hand its posts to other sites without a key. */
export const DISCUSSIONS: Record<string, string[]> = {
  shopkeeper: ["smallbusiness", "retail"], trader: ["smallbusiness", "Entrepreneur"], contractor: ["Construction", "Contractor"], freelancer: ["freelance", "forhire"],
  "it-services": ["freelance", "webdev"], marketing: ["marketing", "smallbusiness"], restaurant: ["restaurantowners", "KitchenConfidential"], "real-estate": ["realtors", "RealEstate"],
  consultant: ["consulting", "smallbusiness"], "cold-outreach": ["sales", "Entrepreneur"], manufacturer: ["manufacturing", "smallbusiness"], transport: ["logistics", "Truckers"],
  health: ["smallbusiness", "medicine"], education: ["Teachers", "freelance"], agriculture: ["farming", "agriculture"],
};

const text = (xml: string) => xml.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

export function parseFeed(xml: string): Video[] {
  return xml.split("<entry>").slice(1).flatMap((e) => {
    const id = /<yt:videoId>([\w-]{11})<\/yt:videoId>/.exec(e)?.[1], title = /<title>([^<]*)<\/title>/.exec(e)?.[1];
    if (!id || !title) return [];
    return [{ id, title: text(title), channel: text(/<name>([^<]*)<\/name>/.exec(e)?.[1] ?? ""), published: /<published>([^<]+)</.exec(e)?.[1] ?? "", short: e.includes(`/shorts/${id}`), views: Number(/views="(\d+)"/.exec(e)?.[1] ?? 0), channelId: /<yt:channelId>([\w-]+)<\/yt:channelId>/.exec(e)?.[1] ?? "" }];
  });
}

// Urdu, Arabic and Hindi scripts, and Urdu written in English letters
const OTHER_SCRIPT = /[\u0600-\u06FF\u0900-\u097F]/;
const ROMAN_URDU = /\b(hai|hain|kaise|kaisay|karein|karen|kya|nahi|nahin|aur|mein|apna|wala|kamayen|karobar|paisay)\b/i;
// a creator's family or gym news is theirs, not business
export const personal = (title: string) => /\b(ivf|pregnan\w*|wedding|baby|birthday|vlog|workout|diet|girlfriend|boyfriend|giveaway)\b/i.test(title);
export const english = (title: string) => !OTHER_SCRIPT.test(title) && !ROMAN_URDU.test(title);

/** What people are watching right now: many views counts for most, and a newer video beats an old one. */
export const heat = (v: Video, now = Date.now()) => v.views / Math.pow(Math.max(0, (now - (Date.parse(v.published) || 0)) / 86_400_000) + 3, 0.8);

/** Like the big feeds: what is popular, lifted for channels you watch and pushed down once you have seen it. */
export const score = (v: Video, prefs: Prefs, now = Date.now()) => heat(v, now) * (1 + Math.min(10, prefs.taste[v.channelId] ?? 0) * 0.5) * (prefs.seen.includes(v.id) ? 0.1 : 1);

/** Hottest first, with no channel taking more than `each` places or two in a row where that can be helped. */
export function best(videos: Video[], limit: number, each = 3, now = Date.now(), prefs: Prefs = NO_PREFS): Video[] {
  const waiting = [...videos].sort((a, b) => score(b, prefs, now) - score(a, prefs, now)), taken = new Map<string, number>(), out: Video[] = [];
  while (out.length < limit) {
    const free = (v: Video) => (taken.get(v.channel) ?? 0) < each;
    let n = waiting.findIndex((v) => free(v) && v.channel !== out.at(-1)?.channel);
    if (n < 0) n = waiting.findIndex(free);
    if (n < 0) break;
    const [v] = waiting.splice(n, 1);
    taken.set(v.channel, (taken.get(v.channel) ?? 0) + 1);
    out.push(v);
  }
  return out;
}

/** Two from the visitor's own line of work for each general business video, while there are some. */
export function nicheFirst(niche: Video[], general: Video[], limit: number): Video[] {
  const out: Video[] = [], n = [...niche], g = [...general];
  while (out.length < limit && (n.length || g.length)) out.push(((out.length + 1) % 3 === 0 ? g.shift() ?? n.shift() : n.shift() ?? g.shift())!);
  return out;
}

/** Every fourth place goes to someone from the visitor's own country, when there is anyone. */
export function withHome(world: Video[], home: Video[], limit: number): Video[] {
  const out: Video[] = [], w = [...world], h = [...home];
  while (out.length < limit && (w.length || h.length)) out.push(((out.length + 1) % 4 === 0 ? h.shift() ?? w.shift() : w.shift() ?? h.shift())!);
  return out;
}

/** Every channel this visitor's feed can draw on, hidden ones included. */
export const channelsFor = (trade: string, country: string, prefs: Prefs): Added[] => [
  ...prefs.added,
  ...CHANNELS.filter((c) => (c.trades === "all" || c.trades.includes(trade)) && (!c.home || c.home === country) && !prefs.added.some((a) => a.id === c.id)).map((c) => ({ id: c.id, name: c.name })),
];

export async function videosFor(trade: string, shortsOnly: boolean, limit = 24, country = "", prefs: Prefs = NO_PREFS): Promise<Video[]> {
  const mine = [
    ...CHANNELS.filter((c) => (c.trades === "all" || c.trades.includes(trade)) && (!c.home || c.home === country) && !prefs.added.some((a) => a.id === c.id))
      .map((c) => ({ ...c, kind: c.home ? "home" : c.trades === "all" ? "general" : "niche", chosen: false })),
    // a channel the visitor added is theirs: nothing is filtered out of it
    ...prefs.added.map((a) => ({ id: a.id, only: undefined, home: undefined, kind: "niche", chosen: true })),
  ].filter((c) => !prefs.hidden.includes(c.id));
  const lists = await Promise.all(mine.map(async (c) => {
    try {
      const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${c.id}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) });
      if (!r.ok) return { kind: c.kind, videos: [] as Video[] };
      return { kind: c.kind, videos: parseFeed(await r.text()).filter((v) => (!shortsOnly || v.short) && (c.chosen || ((!c.only || c.only.test(v.title)) && (!!c.home || english(v.title)) && !personal(v.title)))) };
    } catch { return { kind: c.kind, videos: [] as Video[] }; }
  }));
  const of = (kind: string) => best(lists.filter((l) => l.kind === kind).flatMap((l) => l.videos), limit, 4, Date.now(), prefs);
  return withHome(nicheFirst(of("niche"), of("general"), limit), of("home"), limit);
}

/** Video from the large newsrooms, for the news page. */
export const NEWSROOMS = ["UCNye-wNBqNL5ZzHSJj3l8Bg", "UC16niRr50-MSBwiO3YDb3RA", "UCqnbDFdCpuN8CMEg0VuEBqA", "UC7fWeaHhqgM4Ry-RMpM2YYw", "UCIALMKvObZNtJ6AmdCLP7Lg", "UCrp_UI8XtuYfpiqluWLD7Lw"];
export async function newsVideos(limit = 12): Promise<Video[]> {
  const lists = await Promise.all(NEWSROOMS.map(async (id) => {
    try {
      const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`, { next: { revalidate: 900 }, signal: AbortSignal.timeout(6000) });
      return r.ok ? parseFeed(await r.text()).slice(0, 2) : [];
    } catch { return []; }
  }));
  return lists.flat().sort((a, b) => b.published.localeCompare(a.published)).slice(0, limit);
}
