"use client";
/**
 * Everything Brain is used for, as pictures. Pressing one opens a short form with plain questions, so nobody
 * has to know what to type. The form writes the sentence, and the receipt shows it, which teaches the words.
 */
import { useState } from "react";
import { ShoppingBag, Wallet, HandCoins, Banknote, Users, MessageCircle, Package, Phone, Bell, CalendarCheck, FileText, Search, Monitor, X, type LucideIcon } from "lucide-react";

interface Field { key: string; label: string; number?: boolean; optional?: boolean }
export interface Task { id: string; icon: LucideIcon; name: string; what: string; fields: Field[]; say: (v: Record<string, string>) => string; computer?: boolean }

const amount: Field = { key: "amount", label: "How much money?", number: true };
const who: Field = { key: "name", label: "Customer’s name" };

export const TASKS: Task[] = [
  { id: "sold", icon: ShoppingBag, name: "I sold something", what: "Write down a sale", fields: [amount, { key: "name", label: "Who bought it?", optional: true }], say: (v) => `sold ${v.amount}${v.name ? ` to ${v.name}` : ""}` },
  { id: "spent", icon: Wallet, name: "I spent money", what: "Write down a cost", fields: [amount, { key: "on", label: "On what?", optional: true }], say: (v) => `spent ${v.amount}${v.on ? ` on ${v.on}` : ""}` },
  { id: "credit", icon: HandCoins, name: "Gave on credit", what: "A customer will pay later", fields: [who, amount], say: (v) => `${v.name} owes ${v.amount}` },
  { id: "paid", icon: Banknote, name: "Customer paid", what: "Money came back to you", fields: [who, amount], say: (v) => `received ${v.amount} from ${v.name}` },
  { id: "owes", icon: Users, name: "Who owes me?", what: "See the list", fields: [], say: () => "who owes me" },
  { id: "nudge", icon: MessageCircle, name: "Ask for payment", what: "A polite WhatsApp message", fields: [who], say: (v) => `remind ${v.name} to pay` },
  { id: "stock", icon: Package, name: "Add stock", what: "Goods that arrived", fields: [{ key: "item", label: "What is it?" }, { key: "qty", label: "How many?", number: true }, { key: "buy", label: "Bought at, each", number: true }, { key: "sell", label: "Sell at, each", number: true }], say: (v) => `add ${v.qty} ${v.item} at ${v.buy} sell ${v.sell}` },
  { id: "call", icon: Phone, name: "Call someone", what: "Opens your phone", fields: [{ key: "to", label: "Name or number" }], say: (v) => `call ${v.to}` },
  { id: "remind", icon: Bell, name: "Remind me", what: "So you do not forget", fields: [{ key: "what", label: "About what?" }, { key: "mins", label: "In how many minutes?", number: true }], say: (v) => `remind me to ${v.what} in ${v.mins} minutes` },
  { id: "day", icon: CalendarCheck, name: "How was today?", what: "Sales, costs and credit", fields: [], say: () => "end of day summary" },
  { id: "quote", icon: FileText, name: "Make a price paper", what: "A quotation to hand over", fields: [{ key: "item", label: "For what?" }, { key: "qty", label: "How many?", number: true }, { key: "price", label: "Price, each", number: true }], say: (v) => `quotation for ${v.qty} ${v.item} at ${v.price}` },
  { id: "work", icon: Search, name: "Find work", what: "Government tenders", fields: [{ key: "q", label: "What kind of work?" }], say: (v) => `${v.q} tenders` },
  { id: "app", icon: Monitor, name: "Open on computer", what: "Any program you have", fields: [{ key: "app", label: "Which program?" }], say: (v) => `open ${v.app}`, computer: true },
];

/** Commas and semicolons would read as a second order. */
export const tidy = (v: string) => v.replace(/[,;\n]+/g, " ").replace(/\s+/g, " ").trim();

export function BrainActions({ computer, small, onSay }: { computer: boolean; small: boolean; onSay: (sentence: string) => void }) {
  const [task, setTask] = useState<Task | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const open = (t: Task) => { setValues({}); if (!t.fields.length) { setTask(null); onSay(t.say({})); } else setTask(t); };
  const ready = !!task && task.fields.every((f) => f.optional || tidy(values[f.key] ?? "") !== "");
  return (
    <div className={small ? "tasks small" : "tasks"}>
      {task && (
        <form className="task-form" onSubmit={(e) => { e.preventDefault(); if (!ready) return; onSay(task.say(Object.fromEntries(task.fields.map((f) => [f.key, tidy(values[f.key] ?? "")])))); setTask(null); }}>
          <h2><task.icon size={26} strokeWidth={1.5} aria-hidden="true" /> {task.name}</h2>
          <button type="button" className="task-close" aria-label="Close" onClick={() => setTask(null)}><X size={20} /></button>
          {task.fields.map((f, i) => <label key={f.key}>{f.label}{f.optional && <em> (you can leave this)</em>}<input autoFocus={i === 0} inputMode={f.number ? "numeric" : "text"} value={values[f.key] ?? ""} onChange={(e) => setValues({ ...values, [f.key]: f.number ? e.target.value.replace(/[^\d.]/g, "") : e.target.value })} /></label>)}
          <button type="submit" disabled={!ready}>Done</button>
        </form>
      )}
      <ul>{TASKS.filter((t) => !t.computer || computer).map((t) => <li key={t.id}>
        <button type="button" aria-pressed={task?.id === t.id} title={t.what} onClick={() => open(t)}><t.icon size={small ? 22 : 34} strokeWidth={1.4} aria-hidden="true" /><strong>{t.name}</strong>{!small && <span>{t.what}</span>}</button>
      </li>)}</ul>
    </div>
  );
}
