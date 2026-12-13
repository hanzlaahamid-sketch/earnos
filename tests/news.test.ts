import { describe, it, expect } from "vitest";
import { parseNews, arrange } from "../src/lib/news";

const item = (title: string, date = "Sun, 13 Dec 2026 06:00:00 GMT") => `<item><title><![CDATA[${title}]]></title><link>https://example.com/${encodeURIComponent(title)}</link><description>&lt;p&gt;Prices &amp;amp; jobs&lt;/p&gt;</description><pubDate>${date}</pubDate><media:thumbnail url="https://example.com/a.jpg"/></item>`;

describe("business news", () => {
  it("reads a feed into headline, short line, link and picture, without markup", () => {
    const [s] = parseNews(`<rss><channel><title>x</title>${item("Banks &amp; markets")}</channel></rss>`, "BBC");
    expect(s).toMatchObject({ title: "Banks & markets", line: "Prices & jobs", image: "https://example.com/a.jpg", source: "BBC" });
  });
  it("leaves out items with no safe link or date", () => {
    expect(parseNews("<item><title>a</title><link>javascript:alert(1)</link><pubDate>Sun, 13 Dec 2026 06:00:00 GMT</pubDate></item><item><title>b</title><link>https://x.test/b</link></item>", "x")).toEqual([]);
  });
  it("shows the newest first, once each, and caps one outlet", () => {
    const s = (title: string, at: number, source: string) => ({ title, at, source, link: "https://x.test", line: "", image: "" });
    expect(arrange([s("old", 1, "a"), s("new", 3, "a"), s("New", 2, "b"), s("mid", 2, "a")], 10, 2).map((x) => x.title)).toEqual(["new", "mid"]);
  });
});

describe("stories opened on this site", () => {
  const s = (title: string, link: string) => ({ title, link, line: "", image: "", at: 1, source: "x" });
  it("has a steady address, and finds others on the same subject", async () => {
    const { storyId, related, inTopic } = await import("../src/lib/news");
    expect(storyId("https://a.test/1")).toBe(storyId("https://a.test/1"));
    expect(storyId("https://a.test/1")).toMatch(/^[a-f0-9]{16}$/);
    const mine = s("Oil prices surge after shipping attack", "l1");
    expect(related(mine, [mine, s("Shipping firms warn as oil climbs", "l2"), s("A quiet day in gardening", "l3")]).map((x) => x.link)).toEqual(["l2"]);
    expect(inTopic(mine, "trade")).toBe(true);
    expect(inTopic(s("A quiet day in gardening", "l"), "trade")).toBe(false);
  });
});
