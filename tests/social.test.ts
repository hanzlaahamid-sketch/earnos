import { describe, it, expect } from "vitest";
import { parseFeed, best, withHome, nicheFirst, english, CHANNELS } from "../src/lib/social";
import { TRADES } from "../src/lib/trades";
import { NO_PREFS, readPrefs, cookieValues, watched } from "../src/lib/prefs";
import { inCity } from "../src/lib/fit";
import { newFrom, nextVisit } from "../src/lib/visit";
import { withSearch } from "../src/lib/alerts-store";
import { dueSoon } from "../src/lib/saved-store";
import { plain } from "../src/lib/plain";
import { countVisit, offer } from "../src/lib/install";

const entry = (id: string, title: string, short: boolean) => `<entry><yt:videoId>${id}</yt:videoId><title>${title}</title><link rel="alternate" href="https://www.youtube.com/${short ? "shorts/" : "watch?v="}${id}"/><author><name>Maker</name></author><published>2026-12-13T00:00:00+00:00</published></entry>`;

describe("business feed", () => {
  it("reads a channel feed and knows which videos are shorts", () => {
    const got = parseFeed(`<feed><title>Channel</title>${entry("abcdefghijk", "Price &amp; profit", true)}${entry("ABCDEFGHIJK", "Long talk", false)}</feed>`);
    expect(got.map((v) => [v.id, v.title, v.short])).toEqual([["abcdefghijk", "Price & profit", true], ["ABCDEFGHIJK", "Long talk", false]]);
  });
  const v = (id: string, views: number, channel = id, days = 1) => ({ id, title: id, channel, published: new Date(Date.UTC(2026, 11, 13) - days * 86_400_000).toISOString(), short: true, views, channelId: channel });
  const now = Date.UTC(2026, 11, 13);
  it("puts the most watched first, favours newer ones, and does not let one channel fill the page", () => {
    expect(best([v("small", 10), v("big", 1000), v("old", 1000, "old", 300)], 3, 3, now).map((x) => x.id)).toEqual(["big", "old", "small"]);
    expect(best([v("a1", 900, "a"), v("a2", 800, "a"), v("a3", 700, "a"), v("b1", 5, "b")], 4, 2, now).map((x) => x.id)).toEqual(["a1", "b1", "a2"]);
  });
  it("gives every fourth place to a local creator", () => {
    const world = ["w1", "w2", "w3", "w4"].map((id) => v(id, 1));
    expect(withHome(world, [v("h1", 1)], 5).map((x) => x.id)).toEqual(["w1", "w2", "w3", "h1", "w4"]);
  });
  it("puts the visitor's own trade ahead of general business videos", () => {
    expect(nicheFirst(["n1", "n2", "n3"].map((id) => v(id, 1)), ["g1", "g2"].map((id) => v(id, 999)), 5).map((x) => x.id)).toEqual(["n1", "n2", "g1", "n3", "g2"]);
  });
  it("lifts channels you watch and sinks what you have seen", () => {
    const a = v("a", 100, "A"), b = v("b", 120, "B");
    expect(best([a, b], 2, 3, now, { ...NO_PREFS, taste: { A: 2 } }).map((x) => x.id)).toEqual(["a", "b"]);
    expect(best([a, b], 2, 3, now, { ...NO_PREFS, seen: ["b"] }).map((x) => x.id)).toEqual(["a", "b"]);
  });
  it("keeps a visitor's choices and drops anything malformed", () => {
    const id = "UC" + "x".repeat(22);
    const made = cookieValues(watched({ ...NO_PREFS, added: [{ id, name: "Shop | talk" }] }, "abcdefghijk", id));
    const back = readPrefs((n) => encodeURIComponent(made[n as keyof typeof made]));
    expect(back.added).toEqual([{ id, name: "Shop   talk" }]);
    expect(back.taste[id]).toBe(1);
    expect(back.seen).toEqual(["abcdefghijk"]);
    expect(readPrefs(() => "%E0%A4%A").added).toEqual([]);
    expect(readPrefs(() => "<script>").hidden).toEqual([]);
  });
  it("knows English from Urdu and Hindi", () => {
    expect(english("How to price a product")).toBe(true);
    expect(english("Dukan kaise chalayen")).toBe(false);
    expect(english("کاروبار کا طریقہ")).toBe(false);
  });
  it("has something for every trade", () => {
    for (const t of TRADES) expect(CHANNELS.some((c) => !c.home && (c.trades === "all" || c.trades.includes(t.slug))), t.slug).toBe(true);
  });
});

describe("for you", () => {
  it("keeps only the chosen city, and nothing when no city is chosen", () => {
    const rows = [{ location: "Lahore - Pakistan" }, { location: "Karachi - Pakistan" }, { location: null }];
    expect(inCity(rows, "lahore")).toEqual([rows[0]]);
    expect(inCity(rows, "")).toEqual([]);
  });
});

describe("new since the last visit", () => {
  const hour = 3_600_000;
  it("says nothing is new to a first visitor, and counts from the previous visit afterwards", () => {
    expect(newFrom("", 10 * hour)).toBeNull();
    const first = nextVisit("", 10 * hour);
    expect(newFrom(first, 10 * hour + 60_000)).toBe(10 * hour);
    // two hours later is a new visit: count from where the last one ended
    const later = nextVisit(first, 12 * hour);
    expect(newFrom(later, 12 * hour + 60_000)).toBe(10 * hour);
    expect(newFrom(later, 15 * hour)).toBe(12 * hour);
  });
  it("ignores a cookie it cannot read", () => { expect(newFrom("nonsense", hour)).toBeNull(); });
});

describe("saving a search", () => {
  it("keeps each search once, ignores an empty one, and keeps the last ten", () => {
    const one = withSearch([], " Road ", "", 1_000_000_000);
    expect(one).toHaveLength(1);
    expect(withSearch(one, "road", "")).toBe(one);
    expect(withSearch(one, "  ", "")).toBe(one);
    let many = one;
    for (let i = 0; i < 12; i++) many = withSearch(many, `word ${i}`, "Works", 2_000_000_000 + i);
    expect(many).toHaveLength(10);
  });
});

describe("saved tenders about to close", () => {
  const now = Date.parse("2026-12-13T00:00:00Z"), at = (days: number) => new Date(now + days * 86_400_000).toISOString();
  it("shows only what is still to be sent in within three days, soonest first", () => {
    const list = [
      { id: 1, title: "later", closes: at(2) }, { id: 2, title: "sooner", closes: at(1) }, { id: 3, title: "far", closes: at(9) },
      { id: 4, title: "gone", closes: at(-1) }, { id: 5, title: "sent", closes: at(1), stage: "Submitted" }, { id: 6, title: "open", closes: null },
    ];
    expect(dueSoon(list, now).map((t) => t.id)).toEqual([2, 1]);
  });
});

describe("text from sources", () => {
  it("shows twice-encoded characters as themselves", () => { expect(plain("Immigration &#38; Passports &amp;amp; more")).toBe("Immigration & Passports & more"); });
});

describe("offer to install", () => {
  const hour = 3_600_000;
  it("waits for a second visit and stays away once dismissed", () => {
    const first = countVisit(null, hour);
    expect(offer(first)).toBe(false);
    expect(offer(countVisit(first, hour + 60_000))).toBe(false);
    const second = countVisit(first, 3 * hour);
    expect(offer(second)).toBe(true);
    expect(offer(countVisit({ ...second, dismissed: true }, 9 * hour))).toBe(false);
  });
});
