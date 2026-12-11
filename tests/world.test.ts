import { describe, it, expect } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { migrate } from "@/lib/schema";
import { placeFromTz, openTo, dialCode } from "@/lib/geo/place";
import { phaseAt } from "@/lib/geo/sun";
import { parseWorldBank } from "@/lib/sources/worldbank";
import { parseOverpass, overpassQuery } from "@/lib/sources/osm";
import { storeNotices } from "@/lib/feed-store";
import { saveContact, logCall, callList, getContact, normalPhone } from "@/lib/contacts";

const mem = () => { const d = new DatabaseSync(":memory:"); migrate(d); return d; };

describe("where the visitor is", () => {
  it("reads country and city from the time zone, with a manual override", () => {
    expect(placeFromTz("Asia/Karachi")).toMatchObject({ country: "PK", name: "Pakistan", city: "Karachi" });
    expect(placeFromTz("Asia/Calcutta")?.country).toBe("IN");
    expect(placeFromTz("Asia/Karachi", "GB")).toMatchObject({ country: "GB", city: "London" });
    expect(placeFromTz("Nowhere/City")).toBeNull();
    expect(dialCode("GB")).toBe("44");
  });
  it("keeps only remote jobs open to that country", () => {
    expect(openTo("Worldwide", "PK")).toBe(true);
    expect(openTo("Asia, Europe", "PK")).toBe(true);
    expect(openTo("USA", "PK")).toBe(false);
    expect(openTo("UK, Ukraine", "GB")).toBe(true);
    expect(openTo("Ukraine", "GB")).toBe(false);
    expect(openTo(null, "PK")).toBe(true);
  });
  it("follows the sun", () => {
    const at = (h: string) => phaseAt(new Date(`2026-12-10T${h}:00+05:00`), 33.68, 73.04); // Islamabad
    expect([at("07:00"), at("12:00"), at("16:45"), at("23:00")]).toEqual(["dawn", "day", "sunset", "night"]);
  });
});

describe("worldwide sources", () => {
  it("keeps only open World Bank notices and stores them once", () => {
    const n = { id: "OP00000001", bid_description: "Road works", notice_status: "Published", notice_type: "Invitation for Bids", submission_deadline_date: "2027-01-28T00:00:00Z", submission_deadline_time: "10:00", noticedate: "08-Dec-2026", procurement_group: "CW" };
    const items = parseWorldBank(JSON.stringify({ procnotices: [n, { ...n, id: "OP00000002", submission_deadline_date: "2026-01-01T00:00:00Z" }, { ...n, id: "bad" }] }), new Date("2026-12-10T00:00:00Z"));
    expect(items.map((i) => i.externalId)).toEqual(["OP00000001"]);
    const d = mem();
    expect(storeNotices(d, items, "Kenya").inserted).toBe(1);
    expect(storeNotices(d, items, "Kenya")).toEqual({ inserted: 0, updated: 1 });
    expect(d.prepare("SELECT module, location FROM opportunities").get()).toMatchObject({ module: "construction", location: "Kenya" });
  });
  it("lists businesses with a usable phone, without duplicates", () => {
    const el = (id: number, tags: Record<string, string>) => ({ type: "node", id, tags });
    const json = JSON.stringify({ elements: [el(1, { name: "A", phone: "+92 51 1234567; +92 300 0000000" }), el(2, { name: "A again", phone: "+92511234567" }), el(3, { name: "B", "contact:phone": "0300 1111111", website: "https://b.test" }), el(4, { phone: "1234567" })] });
    expect(parseOverpass(json).map((b) => b.name)).toEqual(["A", "B"]);
    expect(parseOverpass(json, true).map((b) => b.name)).toEqual(["A"]);
    expect(overpassQuery("dentist", 33.7, 73.1, 20)).toContain("around:20000,33.7000,73.1000");
  });
});

describe("cold calling", () => {
  it("uses the country's dialling code and never lists a blocked number", () => {
    expect(normalPhone("020 7946 0000", "44")).toBe("442079460000");
    expect(() => normalPhone("0300 1234567")).toThrow(/country code/);
    const d = mem(); const now = new Date("2026-12-10T08:00:00Z");
    const a = saveContact(d, { name: "Clinic A", phone: "03001234567", dial: "92", field: "clinic" });
    const b = saveContact(d, { name: "Clinic B", phone: "03007654321", dial: "92", field: "clinic" });
    expect(callList(d, "2026-12-10", "clinic")).toHaveLength(2);
    logCall(d, a, "no_answer", now);
    expect(getContact(d, a)).toMatchObject({ status: "contacted", follow_up_on: "2026-12-11" });
    logCall(d, b, "do_not_call", now);
    expect(callList(d, "2026-12-10")).toHaveLength(0);
    expect(callList(d, "2026-12-11").map((c) => c.id)).toEqual([a]);
    expect(() => logCall(d, b, "interested", now)).toThrow(/Do not contact/);
  });
});
