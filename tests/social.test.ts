import { describe, it, expect } from "vitest";
import { parseFeed, mix, CHANNELS } from "../src/lib/social";
import { TRADES } from "../src/lib/trades";
import { inCity } from "../src/lib/fit";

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
