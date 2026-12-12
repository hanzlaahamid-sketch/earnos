/** The arithmetic behind the small business tools, kept apart so it can be tested. */
export const money = (n: number) => (Number.isFinite(n) ? n.toLocaleString("en", { maximumFractionDigits: 2 }) : "0");

/** Spreadsheet text. Cells that would run as formulas are written as plain text. */
export const csv = (rows: (string | number)[][]) => rows.map((r) => r.map((c) => {
  const s = String(c);
  const safe = typeof c === "string" && /^[=+\-@\t]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}).join(",")).join("\r\n");

export function margin(cost: number, price: number, fixed: number, target: number) {
  const profit = price - cost;
  return {
    profit,
    margin: price > 0 ? (profit / price) * 100 : null,
    markup: cost > 0 ? (profit / cost) * 100 : null,
    breakEven: fixed <= 0 ? 0 : profit > 0 ? Math.ceil(fixed / profit) : null,
    targetPrice: target >= 0 && target < 100 ? cost / (1 - target / 100) : null,
  };
}
export const unitCost = (packPrice: number, packSize: number, used: number) => (packSize > 0 ? (packPrice / packSize) * used : 0);
export function commission(price: number, rate: number, split: number) {
  const total = (price * rate) / 100, mine = (total * Math.min(100, Math.max(0, split))) / 100;
  return { total, mine, others: total - mine };
}

/** True when a yyyy-mm-dd date has passed or falls within 30 days. */
export const expiring = (date: string, now = new Date()) => !!date && !Number.isNaN(Date.parse(date)) && Date.parse(date) - now.getTime() < 30 * 86_400_000;
