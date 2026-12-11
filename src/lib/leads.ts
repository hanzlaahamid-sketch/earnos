import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import type { OppType } from "./types";

/** Records the owner types or imports. They are private: public queries exclude source_id 'manual'. */
export const OPP_TYPES: Record<OppType, string> = {
  government_tender: "Government tender",
  private_construction: "Private construction",
  service_lead: "Service / business lead",
  freelance: "Freelance / remote",
  partnership: "Partnership / supplier",
};
export const LEAD_FIELDS = ["title", "type", "organization", "location", "url", "source", "deadline", "contact_name", "contact_email", "value", "currency", "notes"] as const;
export type LeadInput = Partial<Record<(typeof LEAD_FIELDS)[number], string>>;

export const manualStatus = (closesAt: string | null, now = new Date()) => (closesAt && new Date(closesAt).getTime() <= now.getTime() ? "expired" : "active");

const clean = (v: unknown, max = 300) => String(v ?? "").trim().slice(0, max);
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Only http(s) links are stored, because they are rendered as clickable links. */
function cleanUrl(raw: string): string {
  if (!raw) return "";
  let u: URL;
  try { u = new URL(raw); } catch { throw new Error("Link must be a full address starting with http:// or https://"); }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Link must start with http:// or https://");
  u.hash = "";
  for (const k of [...u.searchParams.keys()]) if (k.startsWith("utm_")) u.searchParams.delete(k);
  return u.toString();
}

function deadline(raw: string): string | null {
  if (!raw) return null;
  const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?$/.exec(raw);
  const day = m && new Date(`${m[1]}T00:00:00Z`);
  const iso = m && `${m[1]}T${m[2] ?? "23:59"}:00+05:00`;
  if (!day || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== m[1] || Number.isNaN(Date.parse(iso!))) throw new Error("Deadline must be a real date as YYYY-MM-DD (optionally followed by HH:MM)");
  return iso;
}

export function addLead(d: DatabaseSync, input: LeadInput, now = new Date()): number {
  const title = clean(input.title);
  if (title.length < 3) throw new Error("Title is required (at least 3 characters)");
  const type = (clean(input.type) || "service_lead") as OppType;
  if (!Object.hasOwn(OPP_TYPES, type)) throw new Error(`Unknown type '${type}'. Use one of: ${Object.keys(OPP_TYPES).join(", ")}`);
  const url = cleanUrl(clean(input.url, 1000));
  const org = clean(input.organization) || null;
  const closes = deadline(clean(input.deadline));
  const email = clean(input.contact_email) || null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Contact email does not look valid");
  const rawValue = clean(input.value).replace(/,/g, "");
  const value = rawValue ? Number(rawValue) : null;
  if (value !== null && !(Number.isFinite(value) && value > 0)) throw new Error("Value must be a positive number, or left blank");
  const currency = value === null ? null : clean(input.currency, 3).toUpperCase() || "PKR";

  const dup = (url && d.prepare("SELECT id FROM opportunities WHERE canonical_url=?").get(url))
    || (d.prepare("SELECT id, title, issuer FROM opportunities").all() as { id: number; title: string; issuer: string | null }[]).find((r) => norm(r.title ?? "") === norm(title) && norm(r.issuer ?? "") === norm(org ?? ""));
  if (dup) throw new Error(`Already saved as record #${(dup as { id: number }).id}`);

  const at = now.toISOString();
  const missing = [!url && "No source link", !closes && "No deadline", !email && "No contact email", value === null && "No stated value"].filter(Boolean);
  return Number(d.prepare(`INSERT INTO opportunities(source_id,external_id,canonical_url,title,issuer,location,module,source_name,status,closes_at,closing_timezone,estimated_value,currency,contact_name,contact_email,verification,classification_basis,missing_json,first_seen_at,last_checked_at,last_changed_at,type,notes)
    VALUES('manual',?,?,?,?,?,?,?,?,?,?,?,?,?,?,'unverified','Entered by owner',?,?,?,?,?,?)`).run(
    `M-${crypto.randomUUID().slice(0, 8)}`, url, title, org, clean(input.location) || null, type === "private_construction" ? "construction" : "business",
    clean(input.source) || null, manualStatus(closes, now), closes, closes ? "PKT" : null, value, currency, clean(input.contact_name) || null, email,
    JSON.stringify(missing), at, at, at, type, clean(input.notes, 4000) || null,
  ).lastInsertRowid);
}

/** RFC-4180 style: quoted fields, doubled quotes, newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = "", quoted = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (s[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (quoted) throw new Error("The CSV has an unclosed quote");
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

export const MAX_IMPORT_ROWS = 500;
export function importLeads(d: DatabaseSync, csv: string, defaultType = "service_lead") {
  const [head, ...body] = parseCsv(csv);
  if (!head) throw new Error("The file is empty");
  const cols = head.map((h) => h.trim().toLowerCase());
  if (!cols.includes("title")) throw new Error(`The first row must name the columns and include 'title'. Recognised: ${LEAD_FIELDS.join(", ")}`);
  if (body.length > MAX_IMPORT_ROWS) throw new Error(`At most ${MAX_IMPORT_ROWS} rows per import`);
  let added = 0; const skipped: string[] = [];
  body.forEach((r, i) => {
    const rec = Object.fromEntries(cols.map((c, j) => [c, r[j] ?? ""])) as LeadInput;
    try { addLead(d, { ...rec, type: rec.type?.trim() || defaultType }); added++; }
    catch (e) { skipped.push(`Row ${i + 2}: ${(e as Error).message}`); }
  });
  return { added, skipped, ignoredColumns: cols.filter((c) => !(LEAD_FIELDS as readonly string[]).includes(c)) };
}
