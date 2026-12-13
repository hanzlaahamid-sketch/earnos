/**
 * Plans and what they unlock. Only the site's own tools are ever paid: videos, news and 3D models belong to
 * other people and stay free. Until payments are open, nothing is locked, because nobody could unlock it.
 */
export type Plan = "free" | "monthly" | "yearly" | "lifetime";
export type Feature = "daybook" | "export" | "sync" | "branded-quote" | "bid-planner";

export const LIFETIME_CAP = 100;
export const PRICES = { monthly: 5, yearly: 48, lifetime: 59 } as const;
export const PAID: Feature[] = ["export", "sync", "branded-quote", "bid-planner"];
export const FEATURES: [name: string, free: boolean][] = [
  ["Tender search, notices and closing dates", true], ["Business video feed and news", true], ["3D models and free resources", true],
  ["Day book: sales, expenses, udhaar and stock", true], ["Calculators and quotations", true],
  ["Your book on every device", false], ["Spreadsheet downloads", false], ["Quotations with your own name and details", false], ["Bid planner", false],
];

export interface Holder { plan: Plan; until?: string | null; owner?: boolean }

/** Lifetime never ends. A monthly or yearly plan holds until the date paid to. */
export function hasAccess(user: Holder | null, feature: Feature, open = false, now = Date.now()): boolean {
  if (!open || !PAID.includes(feature) || user?.owner) return true;
  if (!user || user.plan === "free") return false;
  if (user.plan === "lifetime") return true;
  return !!user.until && Date.parse(user.until) > now;
}
