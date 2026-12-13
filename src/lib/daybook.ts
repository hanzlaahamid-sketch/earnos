/**
 * The day's money for a small business. Sales and expenses are kept in the day book; credit goes into the
 * same khata, and goods into the same stock list, that the other tools use. All of it stays in the browser.
 */
export interface Entry { id: number; on: string; kind: "sale" | "expense"; amount: number; note: string; profit?: number; item?: number; qty?: number }
export interface Credit { id: number; name: string; amount: number; gave: boolean; note: string; on: string }
export interface Item { id: number; name: string; qty: number; low: number; buy: number; sell: number }

export const today = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);

/** Cash is what was sold for cash and what was paid back, less what was spent. Credit given is not cash. */
export function totals(entries: Entry[], khata: Credit[], day: string) {
  const mine = entries.filter((e) => e.on === day), credit = khata.filter((c) => c.on === day);
  const sales = sum(mine.filter((e) => e.kind === "sale").map((e) => e.amount)), expenses = sum(mine.filter((e) => e.kind === "expense").map((e) => e.amount));
  const given = sum(credit.filter((c) => c.gave).map((c) => c.amount)), back = sum(credit.filter((c) => !c.gave).map((c) => c.amount));
  return { sales, expenses, given, back, cash: sales + back - expenses, profit: sum(mine.map((e) => e.profit ?? 0)) };
}

/** Who still owes, largest first. */
export function owing(khata: Credit[]) {
  const by = new Map<string, number>();
  for (const c of khata) by.set(c.name, (by.get(c.name) ?? 0) + (c.gave ? c.amount : -c.amount));
  return [...by].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([name, amount]) => ({ name, amount }));
}

export const toReorder = (stock: Item[]) => stock.filter((i) => i.qty <= i.low);

/** Selling something from the stock list takes it off the shelf and knows the profit on it. */
export function sellItem(stock: Item[], id: number, qty: number) {
  const item = stock.find((i) => i.id === id);
  if (!item || qty <= 0) return null;
  return { stock: stock.map((i) => (i.id === id ? { ...i, qty: Math.max(0, i.qty - qty) } : i)), amount: item.sell * qty, profit: (item.sell - item.buy) * qty, note: `${qty} x ${item.name}` };
}

export const reminder = (name: string, amount: string, shop: string) => `Assalam o alaikum ${name}, a friendly reminder: ${amount} is still due${shop ? ` to ${shop}` : ""}. Thank you.`;
export const orderList = (items: Item[]) => `Assalam o alaikum, please send:\n${items.map((i) => `- ${i.name}`).join("\n")}`;
export const daySummary = (day: string, t: ReturnType<typeof totals>, money: (n: number) => string) =>
  `Day ${day}\nSales: ${money(t.sales)}\nExpenses: ${money(t.expenses)}\nCredit given: ${money(t.given)}\nCredit received: ${money(t.back)}\nCash in hand from today: ${money(t.cash)}`;
