export interface PlanStep { key: string; label: string; daysBefore: number; date: Date; passed: boolean; note: string }
/** Default offsets are planning assumptions, NOT legal requirements. Users may edit them. */
export const DEFAULT_STEPS = [
  { key: "docs", label: "Obtain & read tender documents", daysBefore: 21, note: "Check eligibility, registration, bid security and submission method." },
  { key: "clarify", label: "Send clarification questions", daysBefore: 14, note: "Many tenders set their own clarification deadline — check the documents." },
  { key: "pricing", label: "Finish pricing / BOQ", daysBefore: 7, note: "Use your own supplier quotes; do not rely on generic rates." },
  { key: "security", label: "Arrange bid security & forms", daysBefore: 5, note: "Bank instruments can take several working days." },
  { key: "review", label: "Final internal review", daysBefore: 2, note: "Second person checks totals, signatures and attachments." },
  { key: "submit", label: "Submit (buffer before closing)", daysBefore: 1, note: "Portals and couriers fail; do not leave it to the final hour." },
];
export function buildPlan(closing: Date, now = new Date(), steps: { key: string; label: string; daysBefore: number; note: string }[] = DEFAULT_STEPS): PlanStep[] {
  return steps.map((s) => { const date = new Date(closing.getTime() - s.daysBefore * 86_400_000); return { ...s, date, passed: date.getTime() < now.getTime() }; });
}
