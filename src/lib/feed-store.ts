import type { DatabaseSync } from "node:sqlite";
import { matchesKeywords, type Feed, type FeedItem } from "./sources/feeds.ts";
import type { Notice } from "./sources/worldbank.ts";

/** Saves feed listings as private freelance leads. Notes, stage and drafts the owner added are never overwritten. */
export function storeFeedItems(d: DatabaseSync, feed: Pick<Feed, "id" | "name">, items: FeedItem[], keywords: string, now = new Date()) {
  const at = now.toISOString(); let inserted = 0, updated = 0;
  const find = d.prepare("SELECT id FROM opportunities WHERE source_id=? AND external_id=?");
  const status = (i: FeedItem) => (i.closesAt && new Date(i.closesAt) <= now ? "expired" : "active");
  for (const i of items.filter((x) => matchesKeywords(x, keywords))) {
    const details = [i.jobType && `Job type: ${i.jobType}`, i.salary && `Pay as published: ${i.salary}`].filter(Boolean).join(" · ") || null;
    const row = find.get(feed.id, i.externalId) as { id: number } | undefined;
    if (row) {
      d.prepare("UPDATE opportunities SET title=?,issuer=?,location=?,canonical_url=?,closes_at=?,status=?,procurement_type=?,last_checked_at=? WHERE id=?").run(i.title, i.organization, i.location, i.url, i.closesAt, status(i), details, at, row.id);
      updated++;
    } else {
      d.prepare(`INSERT INTO opportunities(source_id,external_id,canonical_url,title,issuer,location,module,sector,procurement_type,source_name,status,published_at,closes_at,verification,classification_basis,missing_json,first_seen_at,last_checked_at,last_changed_at,type)
        VALUES(?,?,?,?,?,?,'business',?,?,?,?,?,?,'source_listed',?,?,?,?,?,'freelance')`).run(feed.id, i.externalId, i.url, i.title, i.organization, i.location, i.category, details, feed.name, status(i), i.publishedAt, i.closesAt,
        `Listed by ${feed.name}`, JSON.stringify(["Whether applicants from your country are accepted (check the listing)", ...(i.salary ? [] : ["Pay not published"])]), at, at, at);
      inserted++;
    }
  }
  // Listings that dropped out of the feed two weeks ago are no longer shown as open.
  d.prepare("UPDATE opportunities SET status='closed' WHERE source_id=? AND status='active' AND last_checked_at < ?").run(feed.id, new Date(now.getTime() - 14 * 86_400_000).toISOString());
  return { inserted, updated };
}

export function storeNotices(d: DatabaseSync, items: Notice[], country: string, now = new Date()) {
  const at = now.toISOString(); let inserted = 0, updated = 0;
  for (const n of items) {
    const row = d.prepare("SELECT id, closes_at FROM opportunities WHERE source_id='worldbank' AND external_id=?").get(n.externalId) as { id: number; closes_at: string | null } | undefined;
    // a moved deadline is worth telling people about
    if (row && (row.closes_at ?? null) !== (n.closesAt ?? null)) d.prepare("INSERT INTO change_log(opportunity_id,changed_at,field,old_value,new_value) VALUES(?,?,'closes_at',?,?)").run(row.id, at, row.closes_at, n.closesAt);
    if (row) { d.prepare("UPDATE opportunities SET title=?,closes_at=?,status='active',last_checked_at=? WHERE id=?").run(n.title, n.closesAt, at, row.id); updated++; continue; }
    const category = n.group === "CW" ? "Works" : n.group === "CS" ? "Consulting" : "Goods and services";
    d.prepare(`INSERT INTO opportunities(source_id,external_id,canonical_url,title,issuer,location,module,sector,procurement_category,procurement_type,procurement_method,reference_no,source_name,source_status,status,published_at,closes_at,closing_timezone,contact_name,contact_email,verification,classification_basis,missing_json,notes,first_seen_at,last_checked_at,last_changed_at,type)
      VALUES('worldbank',?,?,?,?,?,?,?,?,?,?,?,'World Bank','Published','active',?,?,?,?,?,'source_listed','World Bank procurement notice',?,?,?,?,?,'government_tender')`).run(
      n.externalId, n.url, n.title, n.issuer, country, n.group === "CW" ? "construction" : "business", n.project, category, n.type, n.method, n.reference, n.publishedAt, n.closesAt, "As published (time zone not stated)", n.contactName, n.contactEmail,
      JSON.stringify(["Eligibility (read the notice)", "Estimated value"]), n.contactPhone && `Phone on the notice: ${n.contactPhone}`, at, at, at);
    inserted++;
  }
  return { inserted, updated };
}
