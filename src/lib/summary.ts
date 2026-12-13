/** The end-of-day lines: what was taken, what was spent, who owes, what is running out. */
import { today, totals, owing, toReorder, type Entry, type Credit, type Item } from "./daybook";
import { money } from "./calc";

export function summary(entries: Entry[], khata: Credit[], stock: Item[], now = new Date()): { title: string; lines: string[] } | null {
  const before = new Date(now); before.setDate(before.getDate() - 1);
  // in the morning there is little to say about today, so it is yesterday's day that is closed
  const evening = now.getHours() >= 17, day = today(evening ? now : before);
  const t = totals(entries, khata, day), debts = owing(khata), low = toReorder(stock);
  const happened = t.sales || t.expenses || t.given;
  if (!happened && !debts.length && !low.length) return null;
  const lines = happened ? [`Sales ${money(t.sales)}, costs ${money(t.expenses)}`, `Cash ${money(t.cash)}, credit given ${money(t.given)}`] : [`Nothing was written down ${evening ? "today" : "yesterday"}.`];
  if (debts.length) lines.push(`Owed to you: ${debts.slice(0, 3).map((d) => `${d.name} ${money(d.amount)}`).join(", ")}${debts.length > 3 ? ` and ${debts.length - 3} more` : ""}`);
  if (low.length) lines.push(`Running low: ${low.slice(0, 4).map((i) => i.name).join(", ")}`);
  return { title: evening ? "Your day so far" : "Yesterday, and what is owed", lines };
}
