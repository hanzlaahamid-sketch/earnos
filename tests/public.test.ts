import { describe, it, expect } from "vitest";
import { rss } from "@/lib/feed";
import { expiring, csv } from "@/lib/calc";

describe("public extras", () => {
  it("writes a feed that outside text cannot break", () => {
    const out = rss("Tenders <x>", "https://s.test", [{ id: 7, title: 'Pipes & "valves" </title><script>', issuer: "A\u0001B", closes: "2026-12-20T00:00:00Z", seen: "2026-12-12T00:00:00Z" }]);
    expect(out).toContain("Pipes &amp; &quot;valves&quot; &lt;/title&gt;&lt;script&gt;");
    expect(out).toContain("https://s.test/opportunities/7");
    expect(out).not.toContain("<script>");
    expect(out).not.toContain("\u0001");
  });
  it("flags papers that are expired or close to it", () => {
    const now = new Date("2026-12-13T00:00:00Z");
    expect([expiring("2026-12-01", now), expiring("2027-01-05", now), expiring("2027-06-01", now), expiring("", now), expiring("soon", now)]).toEqual([true, true, false, false, false]);
    expect(csv([["@cmd"]])).toBe("'@cmd");
  });
});
