import { describe, it, expect } from "vitest";
import { parseFeed, mix, CHANNELS } from "../src/lib/social";
import { TRADES } from "../src/lib/trades";
import { inCity } from "../src/lib/fit";
import { newFrom, nextVisit } from "../src/lib/visit";
import { withSearch } from "../src/lib/alerts-store";

const entry = (id: string, title: string, short: boolean) => `<entry><yt:videoId>${id}</yt:videoId><title>${title}</title><link rel="alternate" href="https://www.youtube.com/${short ? "shorts/" : "watch?v="}${id}"/><author><name>Maker</name></author><published>2026-12-13T00:00:00+00:00</published></entry>`;

describe("business feed", () => {
  it("reads a channel feed and knows which videos are shorts", () => {
    const got = parseFeed(`<feed><title>Channel</title>${entry("abcdefghijk", "Price &amp; profit", true)}${entry("ABCDEFGHIJK", "Long talk", false)}</feed>`);
    expect(got.map((v) => [v.id, v.title, v.short])).toEqual([["abcdefghijk", "Price & profit", true], ["ABCDEFGHIJK", "Long talk", false]]);
  });
  it("takes one from each channel in turn", () => {
    const v = (id: string) => ({ id, title: id, channel: "", published: "", short: true });
    expect(mix([[v("a1"), v("a2")], [v("b1")]], 3).map((x) => x.id)).toEqual(["a1", "b1", "a2"]);
  });
  it("has something for every trade", () => {
    for (const t of TRADES) expect(CHANNELS.some((c) => c.trades === "all" || c.trades.includes(t.slug)), t.slug).toBe(true);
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
