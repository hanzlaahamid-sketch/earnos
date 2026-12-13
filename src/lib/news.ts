/**
 * Business headlines from the public feeds the outlets publish for this. Only the headline, a short line and
 * the link are shown; the story is read on the outlet's own site. Fetched again every quarter of an hour.
 */
import { createHash } from "node:crypto";

export interface Story { title: string; link: string; line: string; at: number; image: string; source: string }

interface Source { name: string; url: string; only?: RegExp; home?: string }
const MONEY = /econom|market|trade|tariff|business|bank|oil|gold|inflation|stock|invest|dollar|price|tax|compan|jobs|budget|debt|currenc|crypto|finance/i;

export const SOURCES: Source[] = [
  { name: "BBC", url: "https://feeds.bbci.co.uk/news/business/rss.xml" },
  { name: "New York Times", url: "https://rss.nytimes.com/services/xml/rss/nyt/Business.xml" },
  { name: "New York Times", url: "https://rss.nytimes.com/services/xml/rss/nyt/Economy.xml" },
  { name: "CNBC", url: "https://www.cnbc.com/id/10001147/device/rss/rss.html" },
  { name: "CNBC", url: "https://www.cnbc.com/id/10000664/device/rss/rss.html" },
  { name: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml", only: MONEY },
  { name: "France 24", url: "https://www.france24.com/en/business/rss" },
  { name: "DW", url: "https://rss.dw.com/xml/rss-en-bus" },
  { name: "NPR", url: "https://feeds.npr.org/1006/rss.xml" },
  { name: "Dawn", url: "https://www.dawn.com/feeds/business", home: "PK" },
  { name: "Business Recorder", url: "https://www.brecorder.com/feeds/latest-news", only: MONEY, home: "PK" },
];

const clean = (v: string) => v.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/<[^>]*>/g, " ")
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&nbsp;/g, " ").replace(/&amp;amp;/g, "&").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const tag = (xml: string, name: string) => clean(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(xml)?.[1] ?? "");
const short = (v: string, max: number) => (v.length <= max ? v : `${v.slice(0, max).replace(/\s+\S*$/, "")}…`);

export function parseNews(xml: string, source: string): Story[] {
  return xml.split(/<item[\s>]/).slice(1).flatMap((item) => {
    const title = tag(item, "title"), link = tag(item, "link"), at = Date.parse(tag(item, "pubDate"));
    if (!title || !link.startsWith("https://") || Number.isNaN(at)) return [];
    const image = /<(?:media:thumbnail|media:content|enclosure)[^>]*\surl="(https:\/\/[^"]+\.(?:jpe?g|png|webp)[^"]*)"/i.exec(item)?.[1] ?? "";
    return [{ title, link, line: short(tag(item, "description"), 170), at, image: image.replace(/&amp;/g, "&"), source }];
  });
}

/** Newest first, each story once, and no outlet taking the whole page. */
export function arrange(stories: Story[], limit: number, each = 8): Story[] {
  const seen = new Set<string>(), per = new Map<string, number>();
  return [...stories].sort((a, b) => b.at - a.at).filter((s) => {
    const key = s.title.toLowerCase(), n = per.get(s.source) ?? 0;
    if (seen.has(key) || n >= each) return false;
    seen.add(key); per.set(s.source, n + 1);
    return true;
  }).slice(0, limit);
}

/** International outlets for everyone. Give a country to get only the outlets from there. */
export async function news(country = "", limit = 48): Promise<Story[]> {
  return arrange(await gather(SOURCES.filter((s) => (country ? s.home === country : !s.home))), limit);
}

async function gather(sources: Source[]): Promise<Story[]> {
  const lists = await Promise.all(sources.map(async (s) => {
    try {
      const r = await fetch(s.url, { headers: { "user-agent": "Mozilla/5.0 (compatible; EarnOS news reader)" }, next: { revalidate: 900 }, signal: AbortSignal.timeout(7000) });
      if (!r.ok) return [];
      return parseNews(await r.text(), s.name).filter((x) => !s.only || s.only.test(x.title));
    } catch { return []; }
  }));
  return lists.flat();
}

/** A story's own address here: made from its link, so the same story keeps it. */
export const storyId = (link: string) => createHash("sha256").update(link).digest("hex").slice(0, 16);

/** One story, looked for in every feed. Gone once the outlet drops it. */
export async function findStory(id: string): Promise<{ story: Story; related: Story[] } | null> {
  if (!/^[a-f0-9]{16}$/.test(id)) return null;
  const all = await gather(SOURCES);
  const story = all.find((s) => storyId(s.link) === id);
  return story ? { story, related: related(story, all) } : null;
}

const words = (title: string) => new Set(title.toLowerCase().match(/[a-z]{3,}/g)?.filter((w) => !/^(the|and|for|are|its|has|was|but|not|new|say|says|how|why|who|can|may|out|all|his|her|with|from|that|this|what|will|after|over|says|have|more|than|into|about|their|could)$/.test(w)) ?? []);
/** Other headlines sharing at least two telling words, closest first. */
export function related(story: Story, all: Story[], limit = 4): Story[] {
  const mine = words(story.title);
  return all.filter((s) => s.link !== story.link && s.title !== story.title)
    .map((s) => ({ s, n: [...words(s.title)].filter((w) => mine.has(w)).length }))
    .filter((x) => x.n >= 2).sort((a, b) => b.n - a.n || b.s.at - a.s.at).slice(0, limit).map((x) => x.s);
}

export const TOPICS: [key: string, name: string, match: RegExp][] = [
  ["markets", "Markets", /market|stock|shares|bond|invest|index|wall street|bank/i],
  ["economy", "Economy", /econom|inflation|interest rate|gdp|budget|tax|debt|jobs|unemploy/i],
  ["trade", "Trade and energy", /trade|tariff|oil|gas|energy|shipping|export|import|fuel/i],
  ["tech", "Technology", /\bai\b|a\.i\.|tech|chip|software|\bapps?\b|crypto|data|robot/i],
  ["companies", "Companies", /compan|firm|deal|merger|ceo|profit|sales|retail|brand|boss/i],
];
export const inTopic = (s: Story, key: string) => !!TOPICS.find((t) => t[0] === key)?.[2].test(`${s.title} ${s.line}`);
