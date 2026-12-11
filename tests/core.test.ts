import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { parsePpraList, parsePortalDate, parsePpraTotal, parsePpraDetail, classify } from "@/lib/sources/ppra";
import { deriveStatus } from "@/lib/pipeline/status";
import { findDuplicates, dedupeKeys } from "@/lib/pipeline/dedupe";
import { scoreOpportunity, suggestLane } from "@/lib/pipeline/scoring";
import { validateSourceUrl, isPrivateIp } from "@/lib/security/url";
import { politeFetchText } from "@/lib/security/fetcher";
import { approve, canExecute } from "@/lib/approvals";

const html = fs.readFileSync("tests/fixture-ppra-list.html", "utf8");
const NOW = new Date("2026-12-09T12:00:00Z");
const items = parsePpraList(html, NOW.toISOString());

describe("PPRA parsing (real captured page)", () => {
  it("parses all rows with ids, urls, titles", () => {
    expect(items.length).toBe(50);
    for (const i of items) { expect(i.externalId).toMatch(/^[A-Z]{2}\d+/); expect(i.canonicalUrl).toContain("/tender-details/"); expect(i.title.length).toBeGreaterThan(3); }
  });
  it("reads declared total", () => expect(parsePpraTotal(html)).toBe(2185));
  it("parses first record fields", () => {
    const f = items[0];
    expect(f.externalId).toBe("TS0000082163E");
    expect(f.closesAt).toBe("2027-01-11T11:00:00+05:00");
    expect(f.issuer).toContain("Ministry of Energy");
    expect(f.estimatedValue).toBeNull(); // never invented
    expect(f.verification).toBe("source_listed");
  });
  it("dates incl. PM and noon/midnight", () => {
    expect(parsePortalDate("Jan 11, 2027", "11:00 AM")).toBe("2027-01-11T11:00:00+05:00");
    expect(parsePortalDate("Jan 11, 2027", "12:30 PM")).toBe("2027-01-11T12:30:00+05:00");
    expect(parsePortalDate("Jan 11, 2027", "12:05 AM")).toBe("2027-01-11T00:05:00+05:00");
    expect(parsePortalDate("garbage")).toBeNull();
  });
  it("contact email excludes trailing phone text", () => {
    const d = parsePpraDetail("<body>Contact Person: X Contact Email: pakrailrwp@gmail.com Contact Phone: +92-519-270864 Tender Information Estimated Cost Rs. 5,000,000 Bid Security 1 Tender Document Cost Rs. 0 Bid Validity</body>");
    expect(d.contactEmail).toBe("pakrailrwp@gmail.com"); expect(d.estimatedValue).toBe(5000000);
  });
  it("classifies construction only on evidence", () => {
    expect(classify("Works", null, "x").module).toBe("construction");
    expect(classify("Goods", "Miscellaneous", "CCTV cameras").module).toBe("business");
    expect(classify("Goods", null, "Rehabilitation of road").basis).toMatch(/heuristic/);
  });
  it("detail page: unpublished estimated cost stays null", () => {
    const d = parsePpraDetail("<body>Contact Person: A B Contact Email: a@b.pk Tender Information Estimated Cost Rs. --> Bid Security 28,699.98 Tender Document Cost Rs. --> Bid Validity 60 days Procurement &amp; Workflow</body>");
    expect(d.estimatedValue).toBeNull(); expect(d.contactEmail).toBe("a@b.pk"); expect(d.verification).toBe("detail_verified");
  });
});

describe("status & freshness", () => {
  it("active needs Published AND future close", () => {
    expect(deriveStatus({ sourceStatus: "Published", closesAt: "2027-01-01T00:00:00+05:00", verification: "source_listed" }, NOW)).toBe("active");
    expect(deriveStatus({ sourceStatus: "Published", closesAt: "2026-12-01T00:00:00+05:00", verification: "source_listed" }, NOW)).toBe("expired");
    expect(deriveStatus({ sourceStatus: "Published", closesAt: null, verification: "source_listed" }, NOW)).toBe("unverified");
    expect(deriveStatus({ sourceStatus: "Withdrawn", closesAt: "2027-01-01T00:00:00+05:00", verification: "source_listed" }, NOW)).toBe("withdrawn");
  });
});

describe("deduplication", () => {
  it("drops same source id, same url, same attributes", () => {
    const a = items[0];
    const r = findDuplicates([a, { ...a }, { ...a, externalId: "OTHER", canonicalUrl: a.canonicalUrl + "?x=1#y" }, { ...a, externalId: "Z", canonicalUrl: "https://epms.ppra.gov.pk/z" }]);
    expect(r.unique.length).toBe(1); expect(r.duplicates.length).toBe(3);
  });
  it("keeps distinct records (incl. same title+issuer+date, different reference no)", () => expect(findDuplicates(items).unique.length).toBe(50));
  it("keys include source id", () => expect(dedupeKeys(items[0])[0]).toContain("ppra-active-tenders"));
});

describe("scoring", () => {
  const o = items.find((i) => i.module === "construction") ?? items[0];
  it("sums breakdown to total ≤100 and lists missing data", () => {
    const s = scoreOpportunity(o, undefined, NOW);
    expect(s.total).toBe(s.breakdown.reduce((a, b) => a + b.points, 0)); expect(s.total).toBeLessThanOrEqual(100);
    expect(s.missing.length).toBeGreaterThan(0);
    expect(s.breakdown.find((b) => b.key === "economics")!.points).toBe(0); // no published value -> not scored
  });
  it("hard-disqualifies expired separately from the number", () => {
    const s = scoreOpportunity({ ...o, closesAt: "2026-12-01T00:00:00+05:00" }, undefined, NOW);
    expect(s.disqualified).toContain("Closing time has passed");
  });
  it("never suggests direct bid while eligibility unknown", () => expect(suggestLane(o).lane).toBe("research_only"));
  it("scores with everything missing without throwing", () => {
    const s = scoreOpportunity({ ...o, issuer: null, closesAt: null, sourceStatus: null, estimatedValue: null, nature: null, procurementCategory: null }, undefined, NOW);
    expect(s.total).toBeGreaterThanOrEqual(0);
  });
});

describe("SSRF protection", () => {
  it("rejects bad schemes/hosts/ips/ports/creds", () => {
    for (const u of ["http://epms.ppra.gov.pk/", "https://evil.com/", "https://127.0.0.1/", "https://epms.ppra.gov.pk:8443/", "https://u:p@epms.ppra.gov.pk/", "file:///etc/passwd", "not a url", "https://[::1]/"])
      expect(() => validateSourceUrl(u)).toThrow();
    expect(validateSourceUrl("https://epms.ppra.gov.pk/public/x").hostname).toBe("epms.ppra.gov.pk");
  });
  it("classifies private ranges", () => {
    for (const ip of ["10.0.0.1", "192.168.1.1", "172.16.0.1", "127.0.0.1", "169.254.169.254", "::1", "::ffff:10.0.0.1", "fd00::1"]) expect(isPrivateIp(ip)).toBe(true);
    expect(isPrivateIp("8.8.8.8")).toBe(false);
  });
});

describe("fetcher: bounded retries & redirects", () => {
  const mk = (...rs: Response[]) => { let n = 0; return Object.assign(async () => rs[Math.min(n++, rs.length - 1)], { calls: () => n }); };
  it("retries 5xx then succeeds", async () => {
    const f = mk(new Response("x", { status: 503 }), new Response("ok", { status: 200 }));
    expect(await politeFetchText("https://epms.ppra.gov.pk/a", { fetchImpl: f as never, skipDns: true, minIntervalMs: 0 })).toBe("ok");
  });
  it("gives up after bounded retries", async () => {
    const f = mk(new Response("x", { status: 500 }));
    await expect(politeFetchText("https://epms.ppra.gov.pk/b", { fetchImpl: f as never, skipDns: true, minIntervalMs: 0, retries: 1 })).rejects.toThrow();
    expect(f.calls()).toBe(2);
  }, 15000);
  it("refuses redirects and does not retry 404", async () => {
    const r = mk(new Response("", { status: 302, headers: { location: "https://evil.com" } }));
    await expect(politeFetchText("https://epms.ppra.gov.pk/c", { fetchImpl: r as never, skipDns: true, minIntervalMs: 0, retries: 0 })).rejects.toThrow(/Redirect/);
    const n = mk(new Response("", { status: 404 }));
    await expect(politeFetchText("https://epms.ppra.gov.pk/d", { fetchImpl: n as never, skipDns: true, minIntervalMs: 0 })).rejects.toThrow(/404/);
    expect(n.calls()).toBe(1);
  });
});

describe("approval enforcement", () => {
  const req = { action: "send_email" as const, recipient: "a@x.com", content: "Hello" };
  it("allows exact approved action only", () => {
    const a = approve(req);
    expect(canExecute(a, req).ok).toBe(true);
    expect(canExecute(a, { ...req, content: "Hello!" }).ok).toBe(false);
    expect(canExecute(a, { ...req, recipient: "b@x.com" }).ok).toBe(false);
    expect(canExecute(a, { ...req, action: "submit_bid" }).ok).toBe(false);
    expect(canExecute(undefined, req).ok).toBe(false);
    expect(canExecute(approve(req, "rejected"), req).ok).toBe(false);
    expect(canExecute({ ...a, consumed: true }, req).ok).toBe(false);
  });
});

import { buildPlan } from "@/lib/planner";
describe("deadline planner", () => {
  it("orders steps before closing and flags past steps", () => {
    const close = new Date("2027-01-11T11:00:00+05:00");
    const p = buildPlan(close, new Date("2027-01-06T00:00:00+05:00"));
    expect(p.every((s) => s.date < close)).toBe(true);
    expect(p.find((s) => s.key === "docs")!.passed).toBe(true);
    expect(p.find((s) => s.key === "submit")!.passed).toBe(false);
  });
});

import { buildShortlistCsv, csvCell, SHORTLIST_COLUMNS, type ExportRow } from "@/lib/export";
describe("shortlist CSV export", () => {
  const base: ExportRow = { id: 1, external_id: "TS1", title: 'Road, "Phase 2"', issuer: "Org", office: null, location: null, procurement_category: "Works", procurement_type: "Tender Notice", source_status: "Published", published_at: null, closes_at: "2027-01-11T11:00:00+05:00", closing_timezone: "PKT", estimated_value: null, currency: null, bid_security: null, document_fee: null, verification: "source_listed", missing_json: '["estimated_value"]', canonical_url: "https://example.test/t/1", last_checked_at: null };
  it("escapes quotes/commas and keeps unknowns blank (no invented values)", () => {
    const [head, line] = buildShortlistCsv([base], new Date("2026-12-09T00:00:00Z")).trim().split("\r\n");
    expect(head.split(",").length).toBe(SHORTLIST_COLUMNS.length);
    expect(line).toContain('"Road, ""Phase 2"""');
    expect(line).toContain("estimated_value");
    expect(line).toContain(",active,");
  });
  it("re-derives status from the deadline", () => expect(buildShortlistCsv([base], new Date("2027-02-01T00:00:00Z"))).toContain(",expired,"));
  it("neutralises spreadsheet formulas", () => expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)"));
});

import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { addMissingColumns } from "@/lib/schema";
import { backupDatabase, restoreDatabase } from "@/lib/backup";
describe("schema upgrade, backup and restore", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hub-"));
  const file = path.join(dir, "hub.db");
  const rows = (f: string) => { const d = new DatabaseSync(f); const r = d.prepare("SELECT title, type FROM opportunities ORDER BY id").all().map((x) => x.type + ":" + x.title); d.close(); return r; };
  const run = (sql: string) => { const d = new DatabaseSync(file); d.exec(sql); d.close(); };

  it("adds columns to an old database without losing rows, and can run twice", () => {
    run("PRAGMA journal_mode=WAL; CREATE TABLE opportunities(id INTEGER PRIMARY KEY, title TEXT); INSERT INTO opportunities(title) VALUES('old tender')");
    const d = new DatabaseSync(file); addMissingColumns(d); addMissingColumns(d); d.close();
    run("INSERT INTO opportunities(title,type) VALUES('a lead','service_lead')");
    expect(rows(file)).toEqual(["government_tender:old tender", "service_lead:a lead"]);
  });
  it("restores a backup and keeps a safety copy of what it replaced", () => {
    const backup = backupDatabase(file, path.join(dir, "b"), "hub", new Date("2026-12-10T00:00:00Z"));
    run("DELETE FROM opportunities");
    const safety = restoreDatabase(backup, file, path.join(dir, "b"));
    expect(rows(file).length).toBe(2);
    expect(rows(safety!)).toEqual([]);
  });
  it("refuses a file that is not a hub database, leaving the data alone", () => {
    const junk = path.join(dir, "junk.db");
    fs.writeFileSync(junk, "not a database");
    expect(() => restoreDatabase(junk, file, path.join(dir, "b"))).toThrow();
    expect(rows(file).length).toBe(2);
  });
});

import { migrate } from "@/lib/schema";
import { addLead, importLeads, parseCsv } from "@/lib/leads";
import { createDraft, updateDraft, decideDraft, markSent, listDrafts, saveTracking, stageOf } from "@/lib/workflow";
import { addMoney, listMoney, moneyTotals, voidMoney } from "@/lib/money";
import { workQueue } from "@/lib/today";
const mem = () => { const d = new DatabaseSync(":memory:"); migrate(d); return d; };

describe("manual leads", () => {
  it("saves a lead with unknowns left blank, and rejects duplicates and unsafe links", () => {
    const d = mem();
    const id = addLead(d, { title: "Clinic website", organization: "City Clinic", url: "https://example.test/job?id=7&utm_source=x" });
    const r = d.prepare("SELECT * FROM opportunities WHERE id=?").get(id)!;
    expect(r.source_id).toBe("manual"); expect(r.estimated_value).toBeNull(); expect(r.closes_at).toBeNull(); expect(r.status).toBe("active");
    expect(r.canonical_url).toBe("https://example.test/job?id=7");
    expect(() => addLead(d, { title: "clinic  WEBSITE", organization: "city clinic" })).toThrow(/Already saved/);
    expect(() => addLead(d, { title: "Bad link", url: "javascript:alert(1)" })).toThrow(/http/);
    expect(() => addLead(d, { title: "Bad date", deadline: "2027-02-30" })).toThrow(/real date/);
    expect(addLead(d, { title: "Other job", url: "https://example.test/job?id=8" })).toBeGreaterThan(id);
  });
  it("imports CSV with quotes and newlines, reporting skipped rows", () => {
    expect(parseCsv('a,b\r\n"x, ""y""","line1\nline2"\r\n')).toEqual([["a", "b"], ['x, "y"', "line1\nline2"]]);
    const r = importLeads(mem(), "title,type,extra\nLogo design,freelance,z\n,freelance,\nLogo design,,\n", "freelance");
    expect(r.added).toBe(1); expect(r.skipped).toHaveLength(2); expect(r.ignoredColumns).toEqual(["extra"]);
  });
});

describe("draft approval flow", () => {
  const filled = { recipient: "owner@example.test", subject: "Hello", body: "A complete message." };
  it("needs a filled draft, approval of the exact text, and allows one send", () => {
    const d = mem(); const opp = addLead(d, { title: "Roof repair" });
    const id = createDraft(d, opp, "outreach");
    expect(() => decideDraft(d, id, "approved")).toThrow(/who this goes to/);
    updateDraft(d, id, { ...filled, body: "Dear [contact name]" });
    expect(() => decideDraft(d, id, "approved")).toThrow(/contact name/);
    expect(() => markSent(d, id)).toThrow(/No approval/);
    updateDraft(d, id, filled); decideDraft(d, id, "approved");
    expect(stageOf(d, opp)!.stage).toBe("approved");
    updateDraft(d, id, { ...filled, body: "Changed after approval." });
    expect(listDrafts(d, opp)[0].status).toBe("draft");
    expect(() => markSent(d, id)).toThrow(/changed after approval/);
    decideDraft(d, id, "approved"); markSent(d, id);
    expect(stageOf(d, opp)!.stage).toBe("contacted");
    expect(() => markSent(d, id)).toThrow(/already used/);
    expect(() => updateDraft(d, id, filled)).toThrow(/already sent/);
  });
});

describe("money and daily queue", () => {
  it("keeps prospects apart from cash and currencies apart from each other", () => {
    const d = mem(); const add = (kind: string, amount: string, currency = "PKR") => addMoney(d, { opportunityId: null, kind, amount, currency, onDate: "2026-12-10", note: "" });
    add("expected", "50,000"); add("received", "10000"); add("cost", "1500.5"); add("received", "20", "usd");
    expect(() => add("received", "-5")).toThrow(/positive/);
    const [pkr, usd] = moneyTotals(listMoney(d)).sort((a, b) => a.currency.localeCompare(b.currency));
    expect(pkr).toMatchObject({ expected: 50000, received: 10000, cost: 1500.5, net: 8499.5 });
    expect(usd.net).toBe(20);
    voidMoney(d, 1); expect(moneyTotals(listMoney(d)).find((t) => t.currency === "PKR")!.expected).toBe(0);
  });
  it("surfaces due follow-ups and near deadlines only", () => {
    const d = mem(); const now = new Date("2026-12-10T06:00:00Z");
    const soon = addLead(d, { title: "Closing soon", deadline: "2026-12-14" }, now);
    const later = addLead(d, { title: "Closing later", deadline: "2027-01-30" }, now);
    saveTracking(d, soon, { stage: "researching", nextAction: "Read notice", followUpOn: "", notes: "" });
    saveTracking(d, later, { stage: "qualified", nextAction: "", followUpOn: "2026-12-09", notes: "" });
    const q = workQueue(d, now);
    expect(q.deadlines.map((i) => i.id)).toEqual([soon]);
    expect(q.followUps.map((i) => i.id)).toEqual([later]);
  });
});

import { FEEDS, matchesKeywords } from "@/lib/sources/feeds";
import { storeFeedItems } from "@/lib/feed-store";
import { saveSettings, getSettings } from "@/lib/settings";
import { saveSearch, listSearches, markSeen } from "@/lib/saved";
describe("job feeds, settings and saved searches", () => {
  const json = JSON.stringify({ jobs: [
    { id: 1, url: "https://remotive.com/remote-jobs/design/x-1", title: "Logo Designer", company_name: "Acme", category: "Design", salary: "$20/h", publication_date: "2026-12-09T10:00:00" },
    { id: 2, url: "https://evil.test/x", title: "Off-site link" },
  ] });
  const items = FEEDS[0].parse(json);
  it("keeps only listings linking back to the feed, and rejects a changed format", () => {
    expect(items.map((i) => i.externalId)).toEqual(["1"]);
    expect(() => FEEDS[0].parse('{"message":"x"}')).toThrow(/format/);
    expect(matchesKeywords(items[0], "writing, design")).toBe(true);
    expect(matchesKeywords(items[0], "plumbing")).toBe(false);
  });
  it("stores once, keeps the owner's notes, and flags new matches until seen", () => {
    const d = mem(); saveSearch(d, "logos", "logo", "", new Date("2026-12-01T00:00:00Z"));
    expect(storeFeedItems(d, FEEDS[0], items, "").inserted).toBe(1);
    d.prepare("UPDATE opportunities SET notes='mine'").run();
    expect(storeFeedItems(d, FEEDS[0], items, "")).toEqual({ inserted: 0, updated: 1 });
    expect(d.prepare("SELECT notes, type FROM opportunities").get()).toMatchObject({ notes: "mine", type: "freelance" });
    expect(listSearches(d)[0].fresh).toBe(1);
    markSeen(d, 1, new Date("2100-01-01T00:00:00Z")); expect(listSearches(d)[0].fresh).toBe(0);
  });
  it("clamps settings so sources are never read more often than allowed", () => {
    const d = mem(); saveSettings(d, { intervalHours: "1", ppraPages: "99", minValue: "5", goodValue: "10", pec: "yes", categories: "Works" });
    expect(getSettings(d)).toMatchObject({ intervalHours: 6, ppraPages: 10, autoRefresh: false, profile: { registeredWithPEC: true } });
  });
});

import { saveContact, createMessage, editMessage, markMessageSent, logReply, listMessages, getContact, openLink, normalPhone } from "@/lib/contacts";
describe("contacts and messaging", () => {
  it("normalises numbers and refuses duplicates and link-injecting emails", () => {
    const d = mem(); saveContact(d, { name: "Ali", phone: "0300 1234567", dial: "92" });
    expect(normalPhone("+92 300-1234567")).toBe("923001234567");
    expect(() => saveContact(d, { name: "Ali again", phone: "+923001234567" })).toThrow(/already/);
    expect(() => saveContact(d, { name: "Bad", email: "a@b.pk?bcc=x@y.z" })).toThrow(/valid/);
  });
  it("opens the owner's app only for a finished draft, and stops after an opt-out", () => {
    const d = mem(); const id = saveContact(d, { name: "Sana", phone: "03001234567", dial: "92", follow_up_on: "2026-12-12" });
    createMessage(d, id, "offer", "whatsapp");
    const m = () => listMessages(d, id)[0];
    expect(openLink(getContact(d, id)!, m())).toBeNull();
    expect(() => markMessageSent(d, m().id)).toThrow(/your field/);
    editMessage(d, m().id, "Hello", "A finished message.");
    expect(openLink(getContact(d, id)!, m())).toBe("https://wa.me/923001234567?text=A%20finished%20message.");
    markMessageSent(d, m().id);
    expect(getContact(d, id)).toMatchObject({ status: "contacted", follow_up_on: null });
    expect(() => editMessage(d, m().id, "x", "y")).toThrow(/already recorded/);
    logReply(d, id, "whatsapp", "Please stop", true);
    expect(getContact(d, id)!.permission).toBe("do_not_contact");
    expect(() => createMessage(d, id, "follow_up", "whatsapp")).toThrow(/Do not contact/);
    expect(openLink(getContact(d, id)!, { channel: "whatsapp", subject: "", body: "hi" })).toBeNull();
  });
});
