"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { money } from "@/lib/calc";
import { cleanNumber, forWhatsApp } from "@/lib/phone";
import { today, totals, owing, toReorder, sellItem, reminder, orderList, daySummary, type Entry, type Credit, type Item } from "@/lib/daybook";
import { Icon } from "./Icon";

export interface Words { sale: string; expense: string; gave: string; got: string; person: string }
const read = <T,>(key: string, or: T): T => { try { return (JSON.parse(localStorage.getItem(`earnos:${key}`) ?? "null") as T) ?? or; } catch { return or; } };
const keep = (key: string, value: unknown) => { try { localStorage.setItem(`earnos:${key}`, JSON.stringify(value)); } catch { /* storage full or private window */ } };
const newId = () => Date.now();
const wa = (text: string, phone = "") => { const n = cleanNumber(phone); return `https://wa.me/${n ? forWhatsApp(n) : ""}?text=${encodeURIComponent(text)}`; };

export function DayBook({ words, goods = true }: { words: Words; goods?: boolean }) {
  const [ready, setReady] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [khata, setKhata] = useState<Credit[]>([]);
  const [stock, setStock] = useState<Item[]>([]);
  const [phones, setPhones] = useState<Record<string, string>>({});
  const [shop, setShop] = useState("");
  const [f, setF] = useState({ amount: "", name: "", note: "", item: "", qty: "1" });
  const [say, setSay] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the book lives only in this browser
    setEntries(read("daybook", [])); setKhata(read("khata", [])); setStock(read("stock", [])); setPhones(read("phones", {})); setShop(read("shop", "")); setReady(true);
  }, []);

  const day = today(), t = totals(entries, khata, day), debts = owing(khata), low = toReorder(stock);
  const amount = Number(f.amount);
  const done = (text: string) => { setF({ amount: "", name: "", note: "", item: "", qty: "1" }); setSay(text); };

  function addMoney(kind: Entry["kind"]) {
    if (kind === "sale" && f.item) {
      const sold = sellItem(stock, Number(f.item), Number(f.qty));
      if (!sold) return setSay("Choose how many were sold.");
      const price = amount > 0 ? amount : sold.amount;
      const next = [{ id: newId(), on: day, kind, amount: price, note: sold.note, profit: sold.profit + price - sold.amount, item: Number(f.item), qty: Number(f.qty) }, ...entries];
      setStock(sold.stock); keep("stock", sold.stock); setEntries(next); keep("daybook", next);
      return done(`${sold.note} sold for ${money(price)}.`);
    }
    if (!(amount > 0)) return setSay("Type the amount first.");
    const next = [{ id: newId(), on: day, kind, amount, note: f.note.trim() }, ...entries];
    setEntries(next); keep("daybook", next); done(`${kind === "sale" ? words.sale : words.expense} ${money(amount)} added.`);
  }
  function credit(gave: boolean) {
    const name = f.name.trim();
    if (!(amount > 0) || !name) return setSay(`Type the amount and the ${words.person.toLowerCase()} name.`);
    const next = [{ id: newId(), name, amount, gave, note: f.note.trim(), on: day }, ...khata];
    setKhata(next); keep("khata", next); done(`${name}: ${money(amount)} ${gave ? "added to what they owe" : "received"}.`);
  }
  function remove(e: Entry) {
    const next = entries.filter((x) => x.id !== e.id);
    setEntries(next); keep("daybook", next);
    // goods go back on the shelf when a sale of them is taken out
    if (e.item && e.qty) { const s = stock.map((i) => (i.id === e.item ? { ...i, qty: i.qty + e.qty! } : i)); setStock(s); keep("stock", s); }
  }
  const phone = (name: string, value: string) => { const next = { ...phones, [name]: value }; setPhones(next); keep("phones", next); };
  const week = [...Array(7)].map((_, n) => { const d = new Date(); d.setDate(d.getDate() - n); const key = today(d); return { key, label: d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric" }), ...totals(entries, khata, key) }; });

  if (!ready) return <p className="meta">Opening your book…</p>;
  const tile = (label: string, value: number) => <div className="figure"><span>{label}</span><b>{money(value)}</b></div>;
  return (<div className="book">
    <div className="figures">{tile("Cash from today", t.cash)}{tile(`${words.sale}s today`, t.sales)}{tile(`${words.expense}s today`, t.expenses)}{tile(words.gave, t.given)}</div>

    <form className="panel quick" onSubmit={(e) => { e.preventDefault(); addMoney("sale"); }}>
      <label className="big">Amount<input inputMode="decimal" type="number" min="0" step="any" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder="0" /></label>
      <label>{words.person} (for credit)<input list="book-people" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <datalist id="book-people">{[...new Set(khata.map((c) => c.name))].map((n) => <option key={n} value={n} />)}</datalist>
      {goods && stock.length > 0 && <><label>Item sold<select value={f.item} onChange={(e) => setF({ ...f, item: e.target.value })}><option value="">Not from the list</option>{stock.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.qty})</option>)}</select></label>
        <label>How many<input type="number" min="1" inputMode="numeric" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></label></>}
      <label>Note<input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
      <div className="buttons">
        <button type="submit">{words.sale}</button>
        <button type="button" className="ghost" onClick={() => addMoney("expense")}>{words.expense}</button>
        <button type="button" className="ghost" onClick={() => credit(true)}>{words.gave}</button>
        <button type="button" className="ghost" onClick={() => credit(false)}>{words.got}</button>
      </div>
      <p className="msg" role="status">{say}</p>
    </form>

    <div className="split">
      <section className="panel"><h2>Who owes you {debts.length > 0 && <span className="meta">{money(debts.reduce((a, d) => a + d.amount, 0))}</span>}</h2>
        {!debts.length ? <p className="meta">Nobody. Credit you give shows here.</p> : <ul className="lines">{debts.slice(0, 20).map((d) => <li key={d.name}>
          <strong>{d.name}</strong><b>{money(d.amount)}</b>
          <input type="tel" value={phones[d.name] ?? ""} onChange={(e) => phone(d.name, e.target.value)} placeholder="Phone" aria-label={`Phone of ${d.name}`} />
          <a className="btn ghost" href={wa(reminder(d.name, money(d.amount), shop), phones[d.name])} target="_blank" rel="noopener noreferrer"><Icon name="chat" size={14} />Remind</a>
        </li>)}</ul>}
      </section>
      {goods && <section className="panel"><h2>Running low</h2>
        {!low.length ? <p className="meta">{stock.length ? "Nothing is low." : <>Add your goods under <Link href="/tools/stock">Stock list</Link> and they appear here.</>}</p>
          : <><ul className="lines">{low.map((i) => <li key={i.id}><strong>{i.name}</strong><b>{i.qty} left</b></li>)}</ul><a className="btn" href={wa(orderList(low))} target="_blank" rel="noopener noreferrer"><Icon name="send" size={14} />Send order on WhatsApp</a></>}
      </section>}
    </div>

    <section className="panel"><h2>Today</h2>
      {!entries.some((e) => e.on === day) ? <p className="meta">Nothing entered today.</p> : <ul className="lines">{entries.filter((e) => e.on === day).map((e) => <li key={e.id}>
        <strong>{e.note || (e.kind === "sale" ? words.sale : words.expense)}</strong><span className="meta">{e.kind === "sale" ? words.sale : words.expense}</span><b>{e.kind === "expense" ? "-" : ""}{money(e.amount)}</b>
        <button type="button" className="ghost" onClick={() => remove(e)} aria-label={`Remove ${e.note || e.kind}`}>Remove</button></li>)}</ul>}
      {t.profit !== 0 && <p className="meta">Profit on goods sold from your stock list today: {money(t.profit)}</p>}
      <p className="row"><a className="btn" href={wa(daySummary(day, t, money))} target="_blank" rel="noopener noreferrer">Close the day: send summary on WhatsApp</a></p>
    </section>

    <section className="panel"><h2>Last seven days</h2>
      <table><thead><tr><th>Day</th><th>{words.sale}s</th><th>{words.expense}s</th><th>Cash</th></tr></thead><tbody>{week.map((w) => <tr key={w.key}><td>{w.label}</td><td>{money(w.sales)}</td><td>{money(w.expenses)}</td><td>{money(w.cash)}</td></tr>)}</tbody></table>
    </section>

    <p className="row"><label>Your shop or business name (used in reminders)<input value={shop} onChange={(e) => { setShop(e.target.value); keep("shop", e.target.value); }} /></label></p>
    <p className="meta">This book is kept only on this phone or computer. <Link href="/your-data">Download a copy</Link> now and then, so nothing is lost.</p>
  </div>);
}
