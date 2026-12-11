/** World Bank procurement notices: free public API covering many countries. Open data (CC BY 4.0): credit "World Bank". */
export interface Notice { externalId: string; url: string; title: string; issuer: string | null; group: string; method: string | null; reference: string | null; type: string; closesAt: string; publishedAt: string | null; contactName: string | null; contactEmail: string | null; contactPhone: string | null; project: string | null }

export const WB_TYPES = ["Invitation for Bids", "Request for Expression of Interest", "Invitation for Prequalification"];
const text = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 300) : "") || null;
/** The API matches country names as the World Bank writes them. */
const WB_NAMES: Record<string, string> = { EG: "Egypt, Arab Republic of", IR: "Iran, Islamic Republic of", YE: "Yemen, Republic of", VN: "Vietnam", TR: "Turkiye", CD: "Congo, Democratic Republic of", CG: "Congo, Republic of", KG: "Kyrgyz Republic", LA: "Lao People's Democratic Republic", GM: "Gambia, The" };
export const worldBankName = (cc: string, name: string) => WB_NAMES[cc] ?? name;

export function worldBankUrl(country: string, type: string) {
  return `https://search.worldbank.org/api/v2/procnotices?${new URLSearchParams({ format: "json", rows: "50", srt: "submission_deadline_date", order: "desc", project_ctry_name_exact: country, notice_type_exact: type, fl: "id,notice_type,noticedate,submission_deadline_date,submission_deadline_time,project_name,bid_reference_no,bid_description,procurement_group,procurement_method_name,contact_name,contact_email,contact_phone_no,contact_organization,notice_status" })}`;
}

/** Only published notices whose deadline is still ahead. */
export function parseWorldBank(json: string, now = new Date()): Notice[] {
  const j = JSON.parse(json) as { procnotices?: unknown };
  if (!Array.isArray(j.procnotices)) throw new Error("The World Bank feed format has changed");
  return (j.procnotices as Record<string, unknown>[]).flatMap((n) => {
    const id = text(n.id), title = text(n.bid_description) ?? text(n.project_name);
    const day = text(n.submission_deadline_date)?.slice(0, 10), time = text(n.submission_deadline_time);
    const closes = day ? new Date(`${day}T${time && /^\d{1,2}:\d{2}$/.test(time) ? time.padStart(5, "0") : "23:59"}:00Z`) : null;
    if (!id || !/^OP\d+$/.test(id) || !title || !closes || Number.isNaN(closes.getTime()) || closes <= now || text(n.notice_status) !== "Published") return [];
    const published = new Date(`${text(n.noticedate)} UTC`);
    return [{ externalId: id, url: `https://projects.worldbank.org/en/projects-operations/procurement-detail/${id}`, title, issuer: text(n.contact_organization), group: text(n.procurement_group) ?? "", method: text(n.procurement_method_name), reference: text(n.bid_reference_no), type: text(n.notice_type) ?? "", closesAt: closes.toISOString(), publishedAt: Number.isNaN(published.getTime()) ? null : published.toISOString(), contactName: text(n.contact_name), contactEmail: text(n.contact_email), contactPhone: text(n.contact_phone_no), project: text(n.project_name) }];
  });
}
