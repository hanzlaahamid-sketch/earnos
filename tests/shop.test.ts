import { describe, it, expect } from "vitest";
import { totals, owing, sellItem, toReorder, type Entry, type Credit, type Item } from "../src/lib/daybook";
import { hasAccess, PAID } from "../src/lib/plans";
import { GUIDES, faqJson } from "../src/lib/guides";
import { DESKS } from "../src/lib/desks";
import { total, type Row } from "../src/lib/tracker";
import { TRADES } from "../src/lib/trades";
import { FIELDS } from "../src/lib/fields";

const day = "2026-12-13";
const khata: Credit[] = [
  { id: 1, name: "Ali", amount: 500, gave: true, note: "", on: day }, { id: 2, name: "Ali", amount: 200, gave: false, note: "", on: day },
  { id: 3, name: "Sana", amount: 900, gave: true, note: "", on: "2026-12-01" }, { id: 4, name: "Paid up", amount: 50, gave: true, note: "", on: day }, { id: 5, name: "Paid up", amount: 50, gave: false, note: "", on: day },
];

describe("day book", () => {
  it("counts cash without credit given, and only for that day", () => {
    const entries: Entry[] = [{ id: 1, on: day, kind: "sale", amount: 1000, note: "" }, { id: 2, on: day, kind: "expense", amount: 300, note: "" }, { id: 3, on: "2026-12-12", kind: "sale", amount: 9999, note: "" }];
    expect(totals(entries, khata, day)).toMatchObject({ sales: 1000, expenses: 300, given: 550, back: 250, cash: 950 });
  });
  it("lists who still owes, largest first", () => { expect(owing(khata)).toEqual([{ name: "Sana", amount: 900 }, { name: "Ali", amount: 300 }]); });
  it("takes sold goods off the shelf and works out the profit", () => {
    const stock: Item[] = [{ id: 7, name: "Sugar", qty: 6, low: 4, buy: 100, sell: 120 }];
    const sold = sellItem(stock, 7, 3)!;
    expect(sold).toMatchObject({ amount: 360, profit: 60, note: "3 x Sugar" });
    expect(toReorder(sold.stock).map((i) => i.name)).toEqual(["Sugar"]);
    expect(sellItem(stock, 99, 1)).toBeNull();
  });
});

describe("plans", () => {
  const now = Date.parse("2026-12-13T00:00:00Z");
  it("locks nothing until payments are open, and never locks the daily tools", () => {
    expect(hasAccess(null, "export")).toBe(true);
    expect(hasAccess(null, "daybook", true)).toBe(true);
    for (const f of PAID) expect(hasAccess(null, f, true, now)).toBe(false);
  });
  it("keeps lifetime for good and ends a period plan when it runs out", () => {
    expect(hasAccess({ plan: "lifetime" }, "export", true, now)).toBe(true);
    expect(hasAccess({ plan: "monthly", until: "2027-01-01" }, "sync", true, now)).toBe(true);
    expect(hasAccess({ plan: "yearly", until: "2026-12-01" }, "sync", true, now)).toBe(false);
    expect(hasAccess({ plan: "free" }, "sync", true, now)).toBe(false);
  });
});

describe("guides", () => {
  it("have clean unique addresses, a link to pricing and FAQ data that cannot break out of its tag", () => {
    expect(new Set(GUIDES.map((g) => g.slug)).size).toBe(GUIDES.length);
    for (const g of GUIDES) {
      expect(g.slug).toMatch(/^[a-z0-9-]+$/);
      expect(g.next.map(([h]) => h)).toContain("/pricing");
      expect(JSON.parse(faqJson(g)).mainEntity).toHaveLength(g.faq.length);
    }
    expect(faqJson({ ...GUIDES[0], faq: [["</script>", "x"]] })).not.toContain("<");
  });
});

describe("a page for every business", () => {
  it("gives each trade its own day book words and tracker", () => {
    for (const t of TRADES) {
      const d = DESKS[t.slug];
      expect(d, t.slug).toBeTruthy();
      const keys = d.track.fields.map((f) => f.key);
      expect(keys).toContain("name");
      expect(new Set(keys).size).toBe(keys.length);
      if (d.track.total) for (const k of [d.track.total.plus, ...(d.track.total.minus ?? [])]) expect(keys, `${t.slug} ${k}`).toContain(k);
    }
  });
  it("adds up what is still open and takes costs off", () => {
    const rows: Row[] = [{ id: 1, stage: 0, values: { amount: "1000", advance: "400" } }, { id: 2, stage: 3, values: { amount: "500" } }];
    expect(total(rows, DESKS.restaurant.track)).toBe(600);
    expect(total([{ id: 1, stage: 0, values: { amount: "5000", fuel: "1200", other: "300" } }], DESKS.transport.track)).toBe(3500);
    expect(total(rows, DESKS["cold-outreach"].track)).toBeNull();
  });
});

describe("fields", () => {
  it("put every trade in exactly one field", () => {
    const listed = FIELDS.flatMap((f) => f.trades);
    expect([...listed].sort()).toEqual(TRADES.map((t) => t.slug).sort());
    expect(new Set(FIELDS.map((f) => f.slug)).size).toBe(FIELDS.length);
  });
});
