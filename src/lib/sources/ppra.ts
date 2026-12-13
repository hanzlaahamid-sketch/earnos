import { plain } from "../plain.ts";
import * as cheerio from "cheerio";
import type { NormalizedOpportunity } from "../types";
import { politeFetchText } from "../security/fetcher";

export const PPRA_SOURCE = {
  id: "ppra-active-tenders",
  name: "PPRA EPMS – Active Tenders",
  baseUrl: "https://epms.ppra.gov.pk",
  listUrl: "https://epms.ppra.gov.pk/public/tenders/active-tenders",
  country: "PK",
  method: "Public HTML pages (no documented API). No robots.txt is published at the host (404 on 2026-12-09). Polite, rate-limited reads only.",
  // The portal does not print a timezone; PPRA is a Pakistani federal body, so Asia/Karachi (UTC+05:00, no DST) is ASSUMED and flagged on each record.
  tz: "Asia/Karachi", tzOffset: "+05:00",
};

const MONTHS: Record<string, string> = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };
const clean = (s: string | undefined) => plain((s ?? "").replace(/\s+/g, " ").trim());

/** "Jan 11, 2027" (+ optional "11:00 AM") -> ISO with PKT offset. Returns null if unparseable. */
export function parsePortalDate(date: string, time?: string): string | null {
  const m = clean(date).match(/^([A-Za-z]{3})[a-z]*\.? (\d{1,2}), (\d{4})$/);
  if (!m) return null;
  const mon = MONTHS[m[1].toLowerCase()];
  if (!mon) return null;
  let hh = "00", mm = "00";
  const t = clean(time).match(/^(\d{1,2}):(\d{2}) ?([AP]M)?$/i);
  if (t) {
    let h = parseInt(t[1], 10);
    if (t[3]) { const pm = t[3].toUpperCase() === "PM"; if (h === 12) h = pm ? 12 : 0; else if (pm) h += 12; }
    hh = String(h).padStart(2, "0"); mm = t[2];
  }
  return `${m[3]}-${mon}-${m[2].padStart(2, "0")}T${hh}:${mm}:00${PPRA_SOURCE.tzOffset}`;
}

const CONSTRUCTION_WORDS = /\b(construction|civil|road|roads|bridge|building|buildings|rehabilitation|renovation|repair|repairing|pavement|asphalt|canal|drain|drainage|sewerage|water supply|culvert|retaining wall|dam|embankment|boundary wall|carpeting|earthwork|upgradation|improvement of)\b/i;

export function classify(category: string | null, sector: string | null, title: string): { module: "construction" | "business"; basis: string } {
  if (category && /^works$/i.test(category)) return { module: "construction", basis: "Source procurement category is 'Works'" };
  if (sector && /civil works|construction|building|road/i.test(sector)) return { module: "construction", basis: `Source sector is '${sector}'` };
  if (CONSTRUCTION_WORDS.test(title)) return { module: "construction", basis: "Title keyword match (heuristic, review needed)" };
  return { module: "business", basis: "Not identified as construction" };
}

export function parsePpraList(html: string, fetchedAt: string): NormalizedOpportunity[] {
  const $ = cheerio.load(html);
  const out: NormalizedOpportunity[] = [];
  $("tr.cb-rt-main").each((_, el) => {
    const row = $(el);
    const externalId = clean(row.find(".cb-rt-name").first().text());
    const href = row.find('a[href*="/tender-details/"]').first().attr("href");
    if (!externalId || !href) return;
    const detail = row.next("tr.cb-rt-detail");
    const field = (label: string) => {
      let v = "";
      detail.find(".cb-rt-dl").each((__, d) => { if (clean($(d).text()) === label) v = clean($(d).next(".cb-rt-dv").text()); });
      return v || null;
    };
    const tds = row.find("td");
    const title = clean(row.find('[data-label="Tender Details"] strong').first().text());
    const badges = row.find('[data-label="Tender Details"] small.badge').map((__, b) => clean($(b).text())).get();
    const sector = badges[0] ?? field("Sector");
    const referenceNo = badges[1] ?? null;
    const orgBlock = detail.find(".cb-rt-dv").first();
    const issuer = clean(orgBlock.find("strong").first().text()) || null;
    const office = clean(orgBlock.find(".d-block.text-dark").first().text()) || null;
    const location = clean(orgBlock.find("small").first().text()) || null;
    const category = field("Procurement Category");
    const cls = classify(category, sector, title);
    const closeCell = row.find('[data-label="Closing"]');
    const closesAt = parsePortalDate(clean(closeCell.find("strong").first().text()), clean(closeCell.find("small").first().text()));
    const publishedAt = parsePortalDate(clean(row.find('[data-label="Advertised"]').text()));
    const missing = ["Estimated cost (list page does not show it)", "Eligibility / registration requirements", "Bid security and document fee", "Tender documents not reviewed"];
    if (!closesAt) missing.push("Closing date could not be parsed");
    out.push({
      sourceId: PPRA_SOURCE.id, externalId,
      canonicalUrl: new URL(href, PPRA_SOURCE.baseUrl).toString(),
      title, issuer, office, location, module: cls.module, sector,
      procurementCategory: category, procurementType: field("Tender Type"), procurementMethod: null,
      nature: field("Tender Nature"), referenceNo,
      sourceStatus: clean(row.find(".tender-badge").first().text()) || null,
      publishedAt, closesAt, closingTimezone: `${PPRA_SOURCE.tz} (assumed; not printed by source)`,
      estimatedValue: null, currency: null, bidSecurity: null, documentFee: null, contactName: null, contactEmail: null,
      verification: "source_listed", classificationBasis: cls.basis, missing,
      evidence: `Listed on ${PPRA_SOURCE.listUrl} with status "${clean(row.find(".tender-badge").first().text())}"`,
      fetchedAt,
    });
    void tds;
  });
  return out;
}

/** Declared total ("Showing 50 of 2185 tenders") so we can tell the user how much of the listing we hold. */
export function parsePpraTotal(html: string): number | null {
  const m = html.match(/Showing\s+\d+\s+of\s+(\d+)\s+tenders/i);
  return m ? parseInt(m[1], 10) : null;
}

const LABELS: Record<string, string> = {};
export function parsePpraDetail(html: string): Partial<NormalizedOpportunity> {
  const $ = cheerio.load(html);
  const text = clean($("body").text());
  const grab = (label: string, next: string[]) => {
    const i = text.indexOf(label);
    if (i < 0) return null;
    const rest = text.slice(i + label.length).replace(/^:?\s*/, "");
    let end = rest.length;
    for (const n of next) { const j = rest.indexOf(n); if (j >= 0 && j < end) end = j; }
    return clean(rest.slice(0, end)) || null;
  };
  void LABELS;
  const money = (v: string | null) => (v && /\d/.test(v) && !/-->/.test(v) ? v : null);
  const cost = grab("Estimated Cost", ["Bid Security", "Tender Document Cost"]);
  const est = money(cost?.replace(/^Rs\.?\s*/i, "") ?? null);
  const secRaw = grab("Bid Security", ["Tender Document Cost", "Bid Validity"]);
  const feeRaw = grab("Tender Document Cost", ["Bid Validity", "Procurement"]);
  const contactName = grab("Contact Person:", ["Contact Email:"]);
  const contactEmail = text.match(/Contact Email:\s*([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/)?.[1] ?? null;
  const method = grab("Procurement Procedure", ["Sector"]);
  const closeM = text.match(/Closing Date & Time\s+([A-Za-z]+ \d{1,2}, \d{4}) at (\d{1,2}:\d{2} [AP]M)/);
  const estNum = est ? Number(est.replace(/[^\d.]/g, "")) : NaN;
  const missing: string[] = ["Eligibility / registration requirements (read tender documents)"];
  if (!est) missing.push("Estimated cost not published on the portal");
  return {
    estimatedValue: Number.isFinite(estNum) && estNum > 0 ? estNum : null,
    currency: Number.isFinite(estNum) && estNum > 0 ? "PKR" : null,
    bidSecurity: money(secRaw?.replace(/^Rs\.?\s*/i, "") ?? null) ? `Rs. ${secRaw!.replace(/^Rs\.?\s*/i, "")}` : null,
    documentFee: money(feeRaw?.replace(/^Rs\.?\s*/i, "") ?? null) ? `Rs. ${feeRaw!.replace(/^Rs\.?\s*/i, "")}` : null,
    contactName, contactEmail,
    procurementMethod: method,
    closesAt: closeM ? parsePortalDate(closeM[1].replace(/^([A-Za-z]{3})[a-z]*/, "$1"), closeM[2]) ?? undefined : undefined,
    verification: "detail_verified", missing,
  };
}

export async function fetchPpraList(page = 1) {
  const html = await politeFetchText(`${PPRA_SOURCE.listUrl}${page > 1 ? `?page=${page}` : ""}`);
  return { html, total: parsePpraTotal(html) };
}
export async function fetchPpraDetail(url: string) {
  return parsePpraDetail(await politeFetchText(url));
}
