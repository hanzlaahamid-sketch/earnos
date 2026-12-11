import type { DatabaseSync } from "node:sqlite";

/** Only 'received' is cash. Everything else is shown separately and never added to it. */
export const MONEY_KINDS = { expected: "Expected (a hope)", agreed: "Agreed (not yet billed)", invoiced: "Invoiced (not yet cash)", received: "Received (cash)", cost: "Cost paid" } as const;
export type MoneyKind = keyof typeof MONEY_KINDS;
export interface MoneyEntry { id: number; opportunity_id: number | null; kind: MoneyKind; amount: number; currency: string; on_date: string; note: string | null; title: string | null }

export function addMoney(d: DatabaseSync, e: { opportunityId: number | null; kind: string; amount: string; currency: string; onDate: string; note: string }) {
  if (!Object.hasOwn(MONEY_KINDS, e.kind)) throw new Error("Choose what kind of amount this is");
  const amount = Math.round(Number(e.amount.replace(/,/g, "").trim()) * 100) / 100;
  if (!(Number.isFinite(amount) && amount > 0)) throw new Error("Amount must be a positive number");
  const currency = (e.currency.trim() || "PKR").toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error("Currency is a 3-letter code such as PKR or USD");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.onDate) || Number.isNaN(Date.parse(e.onDate))) throw new Error("Date is required");
  if (e.opportunityId !== null && !d.prepare("SELECT 1 FROM opportunities WHERE id=?").get(e.opportunityId)) throw new Error("Record not found");
  d.prepare("INSERT INTO money_entries(opportunity_id,kind,amount,currency,on_date,note,created_at) VALUES(?,?,?,?,?,?,?)").run(e.opportunityId, e.kind, amount, currency, e.onDate, e.note.trim().slice(0, 300) || null, new Date().toISOString());
}
/** Mistakes are struck out, not erased. */
export const voidMoney = (d: DatabaseSync, id: number) => { d.prepare("UPDATE money_entries SET voided=1 WHERE id=?").run(id); };

export const listMoney = (d: DatabaseSync, opportunityId?: number) =>
  d.prepare(`SELECT m.*, o.title FROM money_entries m LEFT JOIN opportunities o ON o.id=m.opportunity_id WHERE m.voided=0 ${opportunityId ? "AND m.opportunity_id=?" : ""} ORDER BY m.on_date DESC, m.id DESC`)
    .all(...(opportunityId ? [opportunityId] : [])) as unknown as MoneyEntry[];

/** Per currency; different currencies are never summed together. */
export function moneyTotals(entries: Pick<MoneyEntry, "kind" | "amount" | "currency">[]) {
  const by = new Map<string, Record<MoneyKind, number>>();
  for (const e of entries) {
    const t = by.get(e.currency) ?? { expected: 0, agreed: 0, invoiced: 0, received: 0, cost: 0 };
    t[e.kind] = Math.round((t[e.kind] + e.amount) * 100) / 100;
    by.set(e.currency, t);
  }
  return [...by].map(([currency, t]) => ({ currency, ...t, net: Math.round((t.received - t.cost) * 100) / 100 }));
}
