/**
 * The business feed. Videos come from the free feed YouTube publishes for every channel and play in
 * YouTube's own player, so nothing is copied or re-uploaded. Only channels chosen here appear.
 */
export interface Video { id: string; title: string; channel: string; published: string; short: boolean }

interface Channel { id: string; trades: string[] | "all"; only?: RegExp }
const BUSINESS = /business|startup|paisa|karobar|earn|sell|market|shop|idea|freelanc|client|profit|invest|price|customer|dukan/i;

export const CHANNELS: Channel[] = [
  { id: "UCM5QNdoIefx6eumjPk8ZTMw", trades: "all", only: BUSINESS }, // Azad Chaiwala (Urdu)
  { id: "UCIv38OrggTu3vNkCAo96-CQ", trades: ["shopkeeper", "trader", "manufacturer", "freelancer", "marketing"] }, // Shopify
  { id: "UCwVXWIlRuw0SlMHhAyfQu0A", trades: ["shopkeeper", "trader"] }, // The Retail Doctor
  { id: "UCw3jwyEmeiRdkS22sOjMsSA", trades: ["freelancer", "it-services", "education", "consultant"], only: BUSINESS }, // Hisham Sarwar (Urdu)
  { id: "UC-b3c7kxa5vU-bnmaROgvog", trades: ["freelancer", "consultant", "it-services", "marketing"] }, // The Futur
  { id: "UCl-Zrl0QhF66lu1aGXaTbfw", trades: ["marketing", "it-services", "freelancer"] }, // Neil Patel
  { id: "UCUyDOdBWhC1MCxEjC46d-zw", trades: ["cold-outreach", "consultant", "marketing", "manufacturer", "health", "transport", "agriculture"] }, // Alex Hormozi
  { id: "UCctXZhXmG-kf3tlIXgVZUlw", trades: ["cold-outreach", "marketing"] }, // GaryVee
  { id: "UCzr30osBdTmuFUS8IfXtXmg", trades: ["contractor"] }, // Essential Craftsman
  { id: "UCFCTrfb1JUJjs3Im8OZDtBw", trades: ["contractor", "manufacturer"] }, // Matt Risinger
  { id: "UC3ZAfS1Z3J_Itfy7Rp745cg", trades: ["real-estate"] }, // Tom Ferry
  { id: "UCJV7Qy0bakHCGnsx4tK7iaw", trades: ["restaurant"] }, // The Restaurant Boss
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
    return [{ id, title: text(title), channel: text(/<name>([^<]*)<\/name>/.exec(e)?.[1] ?? ""), published: /<published>([^<]+)</.exec(e)?.[1] ?? "", short: e.includes(`/shorts/${id}`) }];
  });
}

/** One from each channel in turn, newest first, so no single voice fills the page. */
export function mix(lists: Video[][], limit: number): Video[] {
  const out: Video[] = [];
  for (let i = 0; out.length < limit && lists.some((l) => l[i]); i++) for (const l of lists) if (l[i] && out.length < limit) out.push(l[i]);
  return out;
}

export async function videosFor(trade: string, shortsOnly: boolean, limit = 24): Promise<Video[]> {
  const mine = CHANNELS.filter((c) => c.trades === "all" || c.trades.includes(trade));
  const lists = await Promise.all(mine.map(async (c) => {
    try {
      const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${c.id}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) });
      if (!r.ok) return [];
      return parseFeed(await r.text()).filter((v) => (!c.only || c.only.test(v.title)) && (!shortsOnly || v.short));
    } catch { return []; }
  }));
  return mix(lists.filter((l) => l.length), limit);
}
