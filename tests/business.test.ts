import { describe, it, expect } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { migrate } from "@/lib/schema";
import { TRADES, TOOLS, findTrade } from "@/lib/trades";
import { csv, margin, unitCost, commission } from "@/lib/calc";
import { parseNews, topWords, runRadar, latestNews, openIdeas, closeIdea, demand } from "@/lib/radar";
import { understand } from "@/lib/brain/understand";
import { FIELDS } from "@/lib/sources/osm";

describe("trades", () => {
  it("point only at tools and lead fields that exist, under unique names", () => {
    expect(new Set(TRADES.map((t) => t.slug)).size).toBe(TRADES.length);
    for (const t of TRADES) {
      for (const tool of t.tools) expect(TOOLS[tool]).toBeDefined();
      for (const field of t.leads) expect(FIELDS[field]).toBeDefined();
    }
  });
  it("are recognised from how people describe themselves", () => {
    expect(findTrade("kiryana shop")?.slug).toBe("shopkeeper");
    expect(findTrade("web developer")?.slug).toBe("it-services");
    expect(understand("i am a shopkeeper")).toMatchObject({ tool: "trade", query: "shopkeeper" });
    expect(understand("i am looking for logo design jobs").tool).toBe("find_jobs");
  });
});

describe("business arithmetic", () => {
  it("works out margin, break-even, costing and commission", () => {
    expect(margin(80, 100, 1000, 30)).toMatchObject({ profit: 20, margin: 20, markup: 25, breakEven: 50 });
    expect(margin(100, 90, 1000, 30).breakEven).toBeNull();
    expect(unitCost(200, 1000, 50)).toBe(10);
    expect(commission(1_000_000, 2, 50)).toEqual({ total: 20000, mine: 10000, others: 10000 });
    expect(understand("margin if i buy at 80 and sell at 100")).toMatchObject({ tool: "margin", amount: 80, city: "100" });
  });
  it("never lets a spreadsheet cell run as a formula", () => {
    expect(csv([["=1+1", 'say "hi"', -5]])).toBe('\'=1+1,"say ""hi""",-5');
  });
});

describe("market radar", () => {
  const xml = '<rss><channel><item><title>Shops go online - Daily Paper</title><link>https://news.google.com/rss/articles/a</link><pubDate>Fri, 11 Dec 2026 08:00:00 GMT</pubDate><source url="x">Daily Paper</source></item><item><title>Bad link</title><link>javascript:alert(1)</link></item></channel></rss>';
  it("keeps headlines that link through the news service", () => {
    expect(parseNews(xml)).toEqual([{ title: "Shops go online", url: "https://news.google.com/rss/articles/a", source: "Daily Paper", published: "2026-12-11T08:00:00.000Z" }]);
    expect(topWords(["Supply of solar panels", "Solar panel repair", "Solar pumps"])[0]).toEqual({ word: "solar", n: 3 });
  });
  it("reads news and asks for ideas only as often as allowed", async () => {
    const d = new DatabaseSync(":memory:"); migrate(d);
    let reads = 0, asked = 0;
    const deps = { fetchText: async () => { reads++; return xml; }, ask: async () => { asked++; return '{"ideas":["Add a solar page",5]}'; }, now: new Date("2026-12-12T10:00:00Z") };
    await runRadar(d, deps);
    await runRadar(d, { ...deps, now: new Date("2026-12-12T11:00:00Z") });
    expect([reads, asked]).toEqual([5, 1]);
    expect(latestNews(d)).toHaveLength(1);
    expect(openIdeas(d).map((i) => i.text)).toEqual(["Add a solar page"]);
    closeIdea(d, openIdeas(d)[0].id);
    expect(openIdeas(d)).toEqual([]);
    expect(demand(d).tenders).toBe(0);
  });
});

import { fit, rank } from "@/lib/fit";
import { sourceHealth } from "@/lib/health";
import { tradeBySlug } from "@/lib/trades";

describe("fit ranking", () => {
  const trade = tradeBySlug("contractor")!, now = new Date("2026-12-13T00:00:00Z");
  const base = { title: "Repair of school building", location: "Lahore - Pakistan", procurement_category: "Works", closes_at: "2026-12-23T00:00:00Z", verification: "source_listed", last_checked_at: "2026-12-12T00:00:00Z" };
  it("ranks what matches and gives a reason for every point", () => {
    const good = fit(base, trade, "Lahore", now);
    expect(good.score).toBeGreaterThan(80);
    expect(good.reasons.join(" ")).toMatch(/repair[\s\S]*Works[\s\S]*Lahore[\s\S]*days/);
    const rushed = { ...base, title: "Supply of pens", procurement_category: "Goods", location: "Karachi", closes_at: "2026-12-14T00:00:00Z" };
    expect(fit(rushed, trade, "Lahore", now).score).toBe(0);
    expect(rank([rushed, base], trade, "Lahore", now)[0].o).toBe(base);
  });
  it("says when a source has stopped answering", () => {
    const d = new DatabaseSync(":memory:"); migrate(d);
    const add = d.prepare("INSERT INTO source_runs(source_id,started_at,finished_at,status,error) VALUES(?,?,?,?,?)");
    add.run("a", "2026-12-12T23:00:00Z", "2026-12-12T23:00:00Z", "ok", null);
    add.run("b", "2026-12-10T00:00:00Z", "2026-12-10T00:00:00Z", "ok", null);
    add.run("b", "2026-12-12T00:00:00Z", "2026-12-12T00:00:00Z", "error", "HTTP 500");
    expect(sourceHealth(d, now).sort((x, y) => x.source.localeCompare(y.source)).map((h) => [h.source, h.failing, h.stale])).toEqual([["a", false, false], ["b", true, true]]);
  });
});
