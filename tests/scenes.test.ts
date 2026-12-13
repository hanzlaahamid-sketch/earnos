import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { sceneFor } from "@/lib/scenes";
import { TRADES } from "@/lib/trades";

describe("what stands behind each page", () => {
  it("fits the subject, and every picture it names exists", () => {
    expect(sceneFor("/daybook")).toEqual({ icons: "money", picture: "shop" });
    expect(sceneFor("/business/restaurant")?.icons).toBe("food");
    expect(sceneFor("/business/field/construction-and-property/tools")?.icons).toBe("build");
    const paths = ["/opportunities", "/tools", "/messages", "/invest", "/business", ...TRADES.map((t) => `/business/${t.slug}`)];
    for (const p of paths) { const picture = sceneFor(p)?.picture; if (picture) expect(fs.existsSync(`public/images/backdrops/${picture}.jpg`), picture).toBe(true); }
  });
  it("leaves alone the pages with a world of their own", () => {
    for (const p of ["/", "/news", "/news/story/abc", "/real-estate", "/earnos/login", "/earnos/brain"]) expect(sceneFor(p), p).toBeNull();
  });
});
