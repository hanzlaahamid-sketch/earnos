/**
 * The business feed. Videos come from the free feed YouTube publishes for every channel and play in
 * YouTube's own player, so nothing is copied or re-uploaded. Only channels chosen here appear.
 */
export interface Video { id: string; title: string; channel: string; published: string; short: boolean; views: number }

/** `home` marks a creator shown only to visitors in that country; everything else is English for everyone. */
interface Channel { id: string; trades: string[] | "all"; only?: RegExp; home?: string }
const BUSINESS = /business|startup|paisa|karobar|earn|sell|market|shop|idea|freelanc|client|profit|invest|price|customer|dukan/i;

export const CHANNELS: Channel[] = [
  // American creators on building and running a business, shown for every kind of work
  { id: "UC5fI3kxC-ewZ6ZXEYgznM7g", trades: "all" }, // Codie Sanchez
  { id: "UCyaN6mg5u8Cjy2ZI4ikWaug", trades: "all" }, // My First Million
  { id: "UCF2v8v8te3_u4xhIQ8tGy1g", trades: "all" }, // Noah Kagan
  { id: "UCUyDOdBWhC1MCxEjC46d-zw", trades: ["cold-outreach", "consultant", "marketing", "manufacturer", "health", "transport", "freelancer", "education"] }, // Alex Hormozi
  { id: "UCxCcu9pet4dljrBLf8R5nwA", trades: ["consultant", "cold-outreach", "manufacturer", "health", "education"] }, // Leila Hormozi
  { id: "UCA-mWX9CvCTVFWRMb9bKc9w", trades: ["it-services", "consultant", "marketing", "freelancer"] }, // Dan Martell
  { id: "UCIv38OrggTu3vNkCAo96-CQ", trades: ["shopkeeper", "trader", "manufacturer", "freelancer", "marketing"] }, // Shopify
  { id: "UCwVXWIlRuw0SlMHhAyfQu0A", trades: ["shopkeeper", "trader"] }, // The Retail Doctor
  { id: "UC32FqN3ArzlvDnZvMmtUitA", trades: ["shopkeeper", "trader"] }, // MyWifeQuitHerJob
  { id: "UC-b3c7kxa5vU-bnmaROgvog", trades: ["freelancer", "consultant", "it-services", "marketing"] }, // The Futur
  { id: "UCl-Zrl0QhF66lu1aGXaTbfw", trades: ["marketing", "it-services", "freelancer"] }, // Neil Patel
  { id: "UCctXZhXmG-kf3tlIXgVZUlw", trades: ["cold-outreach", "marketing"] }, // GaryVee
  { id: "UCdlNK1xcy-Sn8liq7feNxWw", trades: ["cold-outreach", "real-estate"] }, // Grant Cardone
  { id: "UCzr30osBdTmuFUS8IfXtXmg", trades: ["contractor"] }, // Essential Craftsman
  { id: "UCFCTrfb1JUJjs3Im8OZDtBw", trades: ["contractor", "manufacturer"] }, // Matt Risinger
  { id: "UC3ZAfS1Z3J_Itfy7Rp745cg", trades: ["real-estate"] }, // Tom Ferry
  { id: "UCG98giOsUxIlXV0rNUhxLew", trades: ["real-estate"] }, // Ryan Serhant
  { id: "UCV6KDgJskWaEckne5aPA0aQ", trades: ["real-estate"] }, // Graham Stephan
  { id: "UCJV7Qy0bakHCGnsx4tK7iaw", trades: ["restaurant"] }, // The Restaurant Boss
  { id: "UCp0rRUsMDlJ1meYAQ6_37Dw", trades: ["agriculture"] }, // Millennial Farmer
  // from Pakistan, for visitors there
  { id: "UCM5QNdoIefx6eumjPk8ZTMw", trades: "all", only: BUSINESS, home: "PK" }, // Azad Chaiwala
  { id: "UCw3jwyEmeiRdkS22sOjMsSA", trades: ["freelancer", "it-services", "education", "consultant", "marketing"], only: BUSINESS, home: "PK" }, // Hisham Sarwar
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
    return [{ id, title: text(title), channel: text(/<name>([^<]*)<\/name>/.exec(e)?.[1] ?? ""), published: /<published>([^<]+)</.exec(e)?.[1] ?? "", short: e.includes(`/shorts/${id}`), views: Number(/views="(\d+)"/.exec(e)?.[1] ?? 0) }];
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

/** Hottest first, with no channel taking more than `each` places or two in a row where that can be helped. */
export function best(videos: Video[], limit: number, each = 3, now = Date.now()): Video[] {
  const waiting = [...videos].sort((a, b) => heat(b, now) - heat(a, now)), taken = new Map<string, number>(), out: Video[] = [];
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

export async function videosFor(trade: string, shortsOnly: boolean, limit = 24, country = ""): Promise<Video[]> {
  const mine = CHANNELS.filter((c) => (c.trades === "all" || c.trades.includes(trade)) && (!c.home || c.home === country));
  const lists = await Promise.all(mine.map(async (c) => {
    const kind = c.home ? "home" : c.trades === "all" ? "general" : "niche";
    try {
      const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${c.id}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) });
      if (!r.ok) return { kind, videos: [] as Video[] };
      return { kind, videos: parseFeed(await r.text()).filter((v) => (!c.only || c.only.test(v.title)) && (c.home || english(v.title)) && !personal(v.title) && (!shortsOnly || v.short)) };
    } catch { return { kind, videos: [] as Video[] }; }
  }));
  const of = (kind: string) => best(lists.filter((l) => l.kind === kind).flatMap((l) => l.videos), limit, 4);
  return withHome(nicheFirst(of("niche"), of("general"), limit), of("home"), limit);
}
