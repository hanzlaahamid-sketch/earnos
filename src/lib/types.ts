export type OppStatus = "active" | "closed" | "expired" | "withdrawn" | "amended" | "awarded" | "unverified";
export type Verification = "source_listed" | "detail_verified" | "unverified";
export type Lane = "direct_bid" | "partnership" | "subcontract" | "supplier" | "research_only";

export type OppType = "government_tender" | "private_construction" | "service_lead" | "freelance" | "partnership";

export interface NormalizedOpportunity {
  sourceId: string; // registry id, e.g. "ppra-active-tenders"
  externalId: string; // identifier at the source
  canonicalUrl: string;
  title: string;
  issuer: string | null;
  office: string | null;
  location: string | null;
  module: "construction" | "business";
  sector: string | null;
  procurementCategory: string | null;
  procurementType: string | null; // Tender Notice, EOI...
  procurementMethod: string | null;
  nature: string | null; // Local / International
  referenceNo: string | null;
  sourceStatus: string | null; // as printed by the source
  publishedAt: string | null; // ISO
  closesAt: string | null; // ISO with offset
  closingTimezone: string | null;
  estimatedValue: number | null; // only when explicitly published
  currency: string | null;
  bidSecurity: string | null;
  documentFee: string | null;
  contactName: string | null;
  contactEmail: string | null;
  verification: Verification;
  classificationBasis: string; // why it was put in this module
  missing: string[];
  evidence: string; // short excerpt supporting the record
  fetchedAt: string;
}

export interface ScoreResult {
  total: number;
  breakdown: { key: string; label: string; points: number; max: number; notes: string[] }[];
  missing: string[];
  disqualified: string[]; // hard rules, reported separately from the score
}
