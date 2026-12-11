import "server-only";
import crypto from "node:crypto";
import { getDb, audit } from "./db";
import { PPRA_SOURCE, fetchPpraList, fetchPpraDetail, parsePpraList } from "./sources/ppra";
import { findDuplicates } from "./pipeline/dedupe";
import { deriveStatus } from "./pipeline/status";
import { scoreOpportunity } from "./pipeline/scoring";
import type { NormalizedOpportunity } from "./types";
import { getSettings } from "./settings";

const TRACKED = ["title", "closes_at", "source_status", "issuer", "estimated_value", "bid_security"] as const;
let running = false; // in-process overlap guard; DB check below covers other processes

export async function refreshPpra(trigger: "manual" | "schedule" = "manual", opts: { pages?: number; detailLimit?: number } = {}) {
  const db = getDb();
  const { pages = 1, detailLimit = 12 } = opts;
  db.prepare("INSERT OR IGNORE INTO sources(id,name,base_url,method) VALUES(?,?,?,?)").run(PPRA_SOURCE.id, PPRA_SOURCE.name, PPRA_SOURCE.baseUrl, PPRA_SOURCE.method);
  db.prepare("UPDATE sources SET min_interval_min=? WHERE id=?").run(getSettings(db).intervalHours * 60, PPRA_SOURCE.id);
  const src = db.prepare("SELECT paused, min_interval_min FROM sources WHERE id=?").get(PPRA_SOURCE.id) as { paused: number; min_interval_min: number };
  if (src.paused) return { ok: false as const, error: "Source is paused" };
  const recent = db.prepare("SELECT started_at FROM source_runs WHERE source_id=? AND status IN ('running','ok') ORDER BY id DESC LIMIT 1").get(PPRA_SOURCE.id) as { started_at: string } | undefined;
  const stale = (iso: string, min: number) => Date.now() - new Date(iso).getTime() > min * 60_000;
  const open = db.prepare("SELECT 1 FROM source_runs WHERE source_id=? AND status='running' AND started_at > ?").get(PPRA_SOURCE.id, new Date(Date.now() - 10 * 60_000).toISOString());
  if (running || open) return { ok: false as const, error: "A refresh is already running" };
  if (trigger === "schedule" && recent && !stale(recent.started_at, src.min_interval_min)) return { ok: false as const, error: "Ran recently; skipped (idempotent)" };

  running = true;
  const startedAt = new Date().toISOString();
  const runId = Number(db.prepare("INSERT INTO source_runs(source_id,started_at,status,trigger) VALUES(?,?,'running',?)").run(PPRA_SOURCE.id, startedAt, trigger).lastInsertRowid);
  let inserted = 0, updated = 0, fetched = 0, dups = 0, total: number | null = null;
  try {
    let items: NormalizedOpportunity[] = [];
    for (let p = 1; p <= pages; p++) {
      const { html, total: t } = await fetchPpraList(p);
      total = t ?? total;
      const parsed = parsePpraList(html, new Date().toISOString());
      if (parsed.length === 0) throw new Error("Parser found 0 rows — the page layout may have changed");
      items.push(...parsed);
    }
    fetched = items.length;
    const dd = findDuplicates(items); items = dd.unique; dups = dd.duplicates.length;

    // Enrich a bounded number of construction records with detail-page facts (polite, sequential).
    let detailed = 0;
    for (const it of items) {
      if (detailed >= detailLimit) break;
      if (it.module !== "construction") continue;
      try { Object.assign(it, await fetchPpraDetail(it.canonicalUrl)); detailed++; } catch (e) { it.missing.push(`Detail page not fetched: ${(e as Error).message}`); }
    }

    const now = new Date().toISOString();
    for (const it of items) {
      const status = deriveStatus(it);
      const sc = scoreOpportunity(it, getSettings(db).profile);
      const row = db.prepare("SELECT * FROM opportunities WHERE source_id=? AND external_id=?").get(it.sourceId, it.externalId) as Record<string, unknown> | undefined;
      const vals = { title: it.title, closes_at: it.closesAt, source_status: it.sourceStatus, issuer: it.issuer, estimated_value: it.estimatedValue, bid_security: it.bidSecurity };
      let id: number;
      if (!row) {
        id = Number(db.prepare(`INSERT INTO opportunities(source_id,external_id,canonical_url,title,issuer,office,location,module,sector,procurement_category,procurement_type,procurement_method,nature,reference_no,source_status,status,published_at,closes_at,closing_timezone,estimated_value,currency,bid_security,document_fee,contact_name,contact_email,verification,classification_basis,missing_json,first_seen_at,last_checked_at,last_changed_at,score,score_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
          .run(it.sourceId, it.externalId, it.canonicalUrl, it.title, it.issuer, it.office, it.location, it.module, it.sector, it.procurementCategory, it.procurementType, it.procurementMethod, it.nature, it.referenceNo, it.sourceStatus, status, it.publishedAt, it.closesAt, it.closingTimezone, it.estimatedValue, it.currency, it.bidSecurity, it.documentFee, it.contactName, it.contactEmail, it.verification, it.classificationBasis, JSON.stringify(sc.missing), now, now, now, sc.total, JSON.stringify(sc)).lastInsertRowid);
        inserted++;
      } else {
        id = row.id as number;
        // A list-only refresh must not erase detail facts captured earlier.
        const keepDetail = it.verification === "source_listed" && row.verification === "detail_verified";
        let changed = false;
        for (const f of TRACKED) {
          if (keepDetail && (f === "estimated_value" || f === "bid_security")) continue;
          const o = row[f] == null ? null : String(row[f]); const n = (vals as Record<string, unknown>)[f] == null ? null : String((vals as Record<string, unknown>)[f]);
          if (o !== n) { changed = true; db.prepare("INSERT INTO change_log(opportunity_id,changed_at,field,old_value,new_value) VALUES(?,?,?,?,?)").run(id, now, f, o, n); }
        }
        if (keepDetail) {
          db.prepare("UPDATE opportunities SET title=?,closes_at=?,source_status=?,status=?,last_checked_at=?,last_changed_at=CASE WHEN ? THEN ? ELSE last_changed_at END WHERE id=?").run(it.title, it.closesAt, it.sourceStatus, status, now, changed ? 1 : 0, now, id);
        } else {
          db.prepare("UPDATE opportunities SET canonical_url=?,title=?,issuer=?,office=?,location=?,module=?,sector=?,procurement_category=?,procurement_type=?,procurement_method=COALESCE(?,procurement_method),nature=?,reference_no=?,source_status=?,status=?,published_at=?,closes_at=?,estimated_value=?,currency=?,bid_security=?,document_fee=?,contact_name=?,contact_email=?,verification=?,missing_json=?,last_checked_at=?,last_changed_at=CASE WHEN ? THEN ? ELSE last_changed_at END,score=?,score_json=? WHERE id=?")
            .run(it.canonicalUrl, it.title, it.issuer, it.office, it.location, it.module, it.sector, it.procurementCategory, it.procurementType, it.procurementMethod, it.nature, it.referenceNo, it.sourceStatus, status, it.publishedAt, it.closesAt, it.estimatedValue, it.currency, it.bidSecurity, it.documentFee, it.contactName, it.contactEmail, it.verification, JSON.stringify(sc.missing), now, changed ? 1 : 0, now, sc.total, JSON.stringify(sc), id);
          updated++;
        }
      }
      const hash = crypto.createHash("sha256").update(JSON.stringify([it.title, it.closesAt, it.sourceStatus])).digest("hex");
      const lastEv = db.prepare("SELECT content_hash FROM evidence WHERE opportunity_id=? ORDER BY id DESC LIMIT 1").get(id) as { content_hash: string } | undefined;
      if (lastEv?.content_hash !== hash) db.prepare("INSERT INTO evidence(opportunity_id,url,excerpt,fetched_at,content_hash) VALUES(?,?,?,?,?)").run(id, it.canonicalUrl, it.evidence, now, hash);
      db.prepare("INSERT INTO score_history(opportunity_id,scored_at,total,breakdown_json) VALUES(?,?,?,?)").run(id, now, sc.total, JSON.stringify(sc));
    }
    // Re-derive status for everything stored (deadline passage) without claiming a recheck of the source.
    for (const r of db.prepare("SELECT id, source_status, closes_at, verification FROM opportunities WHERE source_id='ppra-active-tenders'").all() as { id: number; source_status: string; closes_at: string; verification: NormalizedOpportunity["verification"] }[])
      db.prepare("UPDATE opportunities SET status=? WHERE id=?").run(deriveStatus({ sourceStatus: r.source_status, closesAt: r.closes_at, verification: r.verification }), r.id);

    db.prepare("UPDATE source_runs SET status='ok',finished_at=?,fetched=?,inserted=?,updated=?,duplicates=?,declared_total=? WHERE id=?").run(new Date().toISOString(), fetched, inserted, updated, dups, total, runId);
    audit("source_refresh_ok", { runId, fetched, inserted, updated, total }, trigger);
    return { ok: true as const, fetched, inserted, updated, total };
  } catch (e) {
    const msg = (e as Error).message;
    db.prepare("UPDATE source_runs SET status='error',finished_at=?,error=? WHERE id=?").run(new Date().toISOString(), msg, runId);
    audit("source_refresh_failed", { runId, msg }, trigger);
    return { ok: false as const, error: msg };
  } finally { running = false; }
}
