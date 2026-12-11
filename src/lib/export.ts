import { deriveStatus } from "./pipeline/status.ts";

/** Subset of the opportunities table needed for a manual-review shortlist. */
export interface ExportRow {
  id: number; external_id: string; title: string; issuer: string | null; office: string | null; location: string | null;
  procurement_category: string | null; procurement_type: string | null; source_status: string | null;
  published_at: string | null; closes_at: string | null; closing_timezone: string | null;
  estimated_value: number | null; currency: string | null; bid_security: string | null; document_fee: string | null;
  verification: string; missing_json: string | null; canonical_url: string; last_checked_at: string | null;
}

export const SHORTLIST_COLUMNS = [
  "record_id", "tender_id", "title", "procuring_organization", "office", "location", "category", "type",
  "status_now", "status_at_source", "published_at", "closes_at", "timezone", "estimated_value", "currency",
  "bid_security", "document_fee", "verification", "missing_information", "official_url", "last_checked_at",
  "my_notes_fit", "my_notes_verified_against_official_notice",
] as const;

/** Neutralise spreadsheet formula injection (values come from an external source), then quote for CSV. */
export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function missing(json: string | null): string {
  if (!json) return "";
  try { const m = JSON.parse(json); return Array.isArray(m) ? m.join("; ") : ""; } catch { return ""; }
}

/** Builds the CSV. Missing values stay blank — nothing is estimated. Status is re-derived from the closing time. */
export function buildShortlistCsv(rows: ExportRow[], now = new Date()): string {
  const lines = [SHORTLIST_COLUMNS.join(",")];
  for (const r of rows) {
    const status = deriveStatus({ sourceStatus: r.source_status, closesAt: r.closes_at, verification: r.verification as never }, now);
    const cells = [
      r.id, r.external_id, r.title, r.issuer, r.office, r.location, r.procurement_category, r.procurement_type,
      status, r.source_status, r.published_at, r.closes_at, r.closing_timezone, r.estimated_value, r.currency,
      r.bid_security, r.document_fee, r.verification, missing(r.missing_json), r.canonical_url, r.last_checked_at, "", "",
    ];
    lines.push(cells.map(csvCell).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}
