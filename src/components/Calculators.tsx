"use client";
/** Small business tools. Everything typed here stays in this browser; nothing is sent to the server. */
import { useEffect, useState } from "react";
import { money, csv, margin, unitCost, commission, expiring } from "@/lib/calc";

/** State that survives a reload, kept in this browser only. */
function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`earnos:${key}`);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- what was typed before only exists in the browser
      if (saved) setValue(JSON.parse(saved) as T);
    } catch { /* a private window keeps nothing */ }
    setReady(true);
  }, [key]);
  useEffect(() => { if (ready) try { localStorage.setItem(`earnos:${key}`, JSON.stringify(value)); } catch { /* storage full or blocked */ } }, [key, value, ready]);
  return [value, setValue] as const;
}

const num = (v: string) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const download = (name: string, rows: (string | number)[][]) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
};
const Field = ({ label, value, onChange, type = "number" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) => (
  <label className="tool-field">{label}<input type={type} inputMode={type === "number" ? "decimal" : undefined} value={value} onChange={(e) => onChange(e.target.value)} /></label>
);

function Margin() {
  const [f, set] = useStored("margin", { cost: "", price: "", fixed: "", target: "30" });
  const r = margin(num(f.cost), num(f.price), num(f.fixed), num(f.target));
  return (<div className="card">
    <div className="tool-grid">
      <Field label="Cost of one" value={f.cost} onChange={(cost) => set({ ...f, cost })} />
      <Field label="Selling price of one" value={f.price} onChange={(price) => set({ ...f, price })} />
      <Field label="Monthly fixed costs (rent, wages, bills)" value={f.fixed} onChange={(fixed) => set({ ...f, fixed })} />
      <Field label="Margin you want, %" value={f.target} onChange={(target) => set({ ...f, target })} />
    </div>
    <dl className="kv" aria-live="polite">
      <dt>You keep on each</dt><dd>{money(r.profit)}</dd>
      <dt>Margin</dt><dd>{r.margin === null ? "Enter a price" : `${r.margin.toFixed(1)}% of the price`}</dd>
      <dt>Markup</dt><dd>{r.markup === null ? "Enter a cost" : `${r.markup.toFixed(1)}% over cost`}</dd>
      <dt>Sales needed to cover fixed costs</dt><dd>{r.breakEven === null ? "Not reachable at this price" : `${r.breakEven.toLocaleString("en")} a month`}</dd>
      <dt>Price for your wanted margin</dt><dd>{r.targetPrice === null ? "Choose a margin under 100%" : money(r.targetPrice)}</dd>
    </dl>
  </div>);
}

interface Line { id: number; name: string; qty: string; price: string }
function Quote() {
  const [f, set] = useStored("quote", { from: "", to: "", kind: "Quotation", tax: "0", discount: "0", note: "Valid for 15 days.", lines: [{ id: 1, name: "", qty: "1", price: "" }] as Line[] });
  const sub = f.lines.reduce((s, l) => s + num(l.qty) * num(l.price), 0);
  const discount = Math.min(sub, num(f.discount)), tax = (sub - discount) * num(f.tax) / 100;
  const edit = (id: number, part: Partial<Line>) => set({ ...f, lines: f.lines.map((l) => (l.id === id ? { ...l, ...part } : l)) });
  return (<div className="card sheet">
    <div className="tool-grid">
      <Field label="Your business" type="text" value={f.from} onChange={(from) => set({ ...f, from })} />
      <Field label="Customer" type="text" value={f.to} onChange={(to) => set({ ...f, to })} />
      <label className="tool-field">Type<select value={f.kind} onChange={(e) => set({ ...f, kind: e.target.value })}><option>Quotation</option><option>Invoice</option></select></label>
      <Field label="Tax, %" value={f.tax} onChange={(tax) => set({ ...f, tax })} />
      <Field label="Discount (amount)" value={f.discount} onChange={(discount) => set({ ...f, discount })} />
    </div>
    <h2 className="print-title">{f.kind}</h2>
    <table className="tool-table"><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th><th className="no-print"><span className="sr">Remove</span></th></tr></thead>
      <tbody>{f.lines.map((l) => <tr key={l.id}>
        <td><input aria-label="Item" value={l.name} onChange={(e) => edit(l.id, { name: e.target.value })} /></td>
        <td><input aria-label="Quantity" inputMode="decimal" value={l.qty} onChange={(e) => edit(l.id, { qty: e.target.value })} /></td>
        <td><input aria-label="Price" inputMode="decimal" value={l.price} onChange={(e) => edit(l.id, { price: e.target.value })} /></td>
        <td>{money(num(l.qty) * num(l.price))}</td>
        <td className="no-print"><button type="button" className="ghost" onClick={() => set({ ...f, lines: f.lines.filter((x) => x.id !== l.id) })}>Remove</button></td></tr>)}</tbody></table>
    <p className="total">Subtotal {money(sub)}{discount ? ` · Discount ${money(discount)}` : ""}{tax ? ` · Tax ${money(tax)}` : ""} · <strong>Total {money(sub - discount + tax)}</strong></p>
    <Field label="Note" type="text" value={f.note} onChange={(note) => set({ ...f, note })} />
    <p className="row no-print">
      <button type="button" onClick={() => set({ ...f, lines: [...f.lines, { id: Date.now(), name: "", qty: "1", price: "" }] })}>Add item</button>
      <button type="button" className="ghost" onClick={() => window.print()}>Print or save as PDF</button>
    </p>
  </div>);
}

interface Entry { id: number; name: string; amount: number; gave: boolean; note: string; on: string }
function Khata() {
  const [entries, set] = useStored<Entry[]>("khata", []);
  const [f, setF] = useState({ name: "", amount: "", note: "" });
  const add = (gave: boolean) => {
    if (!f.name.trim() || num(f.amount) <= 0) return;
    set([{ id: Date.now(), name: f.name.trim(), amount: num(f.amount), gave, note: f.note.trim(), on: new Date().toISOString().slice(0, 10) }, ...entries]);
    setF({ name: "", amount: "", note: "" });
  };
  const balances = [...entries.reduce((m, e) => m.set(e.name, (m.get(e.name) ?? 0) + (e.gave ? e.amount : -e.amount)), new Map<string, number>())].filter(([, v]) => v !== 0).sort((a, b) => b[1] - a[1]);
  return (<div className="card">
    <div className="tool-grid">
      <Field label="Person" type="text" value={f.name} onChange={(name) => setF({ ...f, name })} />
      <Field label="Amount" value={f.amount} onChange={(amount) => setF({ ...f, amount })} />
      <Field label="Note" type="text" value={f.note} onChange={(note) => setF({ ...f, note })} />
    </div>
    <p className="row"><button type="button" onClick={() => add(true)}>I gave (they owe me)</button><button type="button" className="ghost" onClick={() => add(false)}>I received</button></p>
    <h2>Balances</h2>
    {balances.length === 0 ? <p className="empty">Nobody owes anything yet.</p> : <dl className="kv">{balances.map(([name, v]) => <div key={name} className="pair"><dt>{name}</dt><dd>{v > 0 ? `owes you ${money(v)}` : `you owe ${money(-v)}`}</dd></div>)}</dl>}
    {entries.length > 0 && (<>
      <h2>Entries</h2>
      <table className="tool-table"><tbody>{entries.map((e) => <tr key={e.id}><td>{e.on}</td><td>{e.name}</td><td>{e.gave ? "gave" : "received"} {money(e.amount)}</td><td>{e.note}</td><td><button type="button" className="ghost" aria-label={`Remove entry for ${e.name}`} onClick={() => set(entries.filter((x) => x.id !== e.id))}>Remove</button></td></tr>)}</tbody></table>
      <button type="button" className="ghost" onClick={() => download("khata.csv", [["Date", "Person", "Type", "Amount", "Note"], ...entries.map((e) => [e.on, e.name, e.gave ? "gave" : "received", e.amount, e.note])])}>Download as spreadsheet</button>
    </>)}
  </div>);
}

interface Item { id: number; name: string; qty: number; low: number; buy: number; sell: number }
function Stock() {
  const [items, set] = useStored<Item[]>("stock", []);
  const [f, setF] = useState({ name: "", qty: "", low: "", buy: "", sell: "" });
  const add = () => {
    if (!f.name.trim()) return;
    set([...items, { id: Date.now(), name: f.name.trim(), qty: num(f.qty), low: num(f.low), buy: num(f.buy), sell: num(f.sell) }]);
    setF({ name: "", qty: "", low: "", buy: "", sell: "" });
  };
  const move = (id: number, by: number) => set(items.map((i) => (i.id === id ? { ...i, qty: Math.max(0, i.qty + by) } : i)));
  const low = items.filter((i) => i.qty <= i.low);
  return (<div className="card">
    <div className="tool-grid">
      <Field label="Item" type="text" value={f.name} onChange={(name) => setF({ ...f, name })} />
      <Field label="In stock" value={f.qty} onChange={(qty) => setF({ ...f, qty })} />
      <Field label="Warn at" value={f.low} onChange={(l) => setF({ ...f, low: l })} />
      <Field label="Buy price" value={f.buy} onChange={(buy) => setF({ ...f, buy })} />
      <Field label="Sell price" value={f.sell} onChange={(sell) => setF({ ...f, sell })} />
    </div>
    <button type="button" onClick={add}>Add item</button>
    {low.length > 0 && <p role="status" className="msg bad">Running low: {low.map((i) => i.name).join(", ")}</p>}
    {items.length > 0 && (<>
      <table className="tool-table"><thead><tr><th>Item</th><th>Stock</th><th>Sell</th><th><span className="sr">Change</span></th></tr></thead>
        <tbody>{items.map((i) => <tr key={i.id}><td>{i.name}</td><td>{i.qty}</td><td>{money(i.sell)}</td>
          <td className="row"><button type="button" className="ghost" onClick={() => move(i.id, -1)}>Sold 1</button><button type="button" className="ghost" onClick={() => move(i.id, 1)}>Add 1</button><button type="button" className="ghost" aria-label={`Remove ${i.name}`} onClick={() => set(items.filter((x) => x.id !== i.id))}>Remove</button></td></tr>)}</tbody></table>
      <p className="total">Stock cost {money(items.reduce((s, i) => s + i.qty * i.buy, 0))} · <strong>Worth {money(items.reduce((s, i) => s + i.qty * i.sell, 0))} at your prices</strong></p>
      <button type="button" className="ghost" onClick={() => download("stock.csv", [["Item", "Stock", "Warn at", "Buy", "Sell"], ...items.map((i) => [i.name, i.qty, i.low, i.buy, i.sell])])}>Download as spreadsheet</button>
    </>)}
  </div>);
}

interface Part { id: number; name: string; pack: string; size: string; used: string }
function Costing() {
  const [f, set] = useStored("costing", { share: "35", extra: "", parts: [{ id: 1, name: "", pack: "", size: "", used: "" }] as Part[] });
  const total = f.parts.reduce((s, p) => s + unitCost(num(p.pack), num(p.size), num(p.used)), 0) + num(f.extra);
  const share = num(f.share);
  const edit = (id: number, part: Partial<Part>) => set({ ...f, parts: f.parts.map((p) => (p.id === id ? { ...p, ...part } : p)) });
  return (<div className="card">
    <table className="tool-table"><thead><tr><th>Ingredient or material</th><th>Price of a pack</th><th>Pack size</th><th>Used in one</th><th><span className="sr">Remove</span></th></tr></thead>
      <tbody>{f.parts.map((p) => <tr key={p.id}>
        <td><input aria-label="Name" value={p.name} onChange={(e) => edit(p.id, { name: e.target.value })} /></td>
        <td><input aria-label="Pack price" inputMode="decimal" value={p.pack} onChange={(e) => edit(p.id, { pack: e.target.value })} /></td>
        <td><input aria-label="Pack size" inputMode="decimal" value={p.size} onChange={(e) => edit(p.id, { size: e.target.value })} /></td>
        <td><input aria-label="Amount used" inputMode="decimal" value={p.used} onChange={(e) => edit(p.id, { used: e.target.value })} /></td>
        <td><button type="button" className="ghost" onClick={() => set({ ...f, parts: f.parts.filter((x) => x.id !== p.id) })}>Remove</button></td></tr>)}</tbody></table>
    <p className="row"><button type="button" onClick={() => set({ ...f, parts: [...f.parts, { id: Date.now(), name: "", pack: "", size: "", used: "" }] })}>Add line</button></p>
    <div className="tool-grid">
      <Field label="Labour and other cost per item" value={f.extra} onChange={(extra) => set({ ...f, extra })} />
      <Field label="Cost should be this % of the price" value={f.share} onChange={(s) => set({ ...f, share: s })} />
    </div>
    <p className="total">One costs {money(total)} · <strong>{share > 0 && share <= 100 ? `Charge about ${money(total * 100 / share)}` : "Enter a share between 1 and 100"}</strong></p>
    <p className="meta">Use the same unit for pack size and amount used (grams with grams, pieces with pieces).</p>
  </div>);
}

function Commission() {
  const [f, set] = useStored("commission", { price: "", rate: "2", split: "100" });
  const r = commission(num(f.price), num(f.rate), num(f.split));
  return (<div className="card">
    <div className="tool-grid">
      <Field label="Deal value" value={f.price} onChange={(price) => set({ ...f, price })} />
      <Field label="Commission, %" value={f.rate} onChange={(rate) => set({ ...f, rate })} />
      <Field label="Your share of it, %" value={f.split} onChange={(split) => set({ ...f, split })} />
    </div>
    <dl className="kv" aria-live="polite"><dt>Total commission</dt><dd>{money(r.total)}</dd><dt>Yours</dt><dd>{money(r.mine)}</dd><dt>Others</dt><dd>{money(r.others)}</dd></dl>
  </div>);
}

interface Doc { name: string; have: boolean; expires: string }
const USUAL = ["National ID or company registration", "Tax number and last tax return", "Sales tax registration", "Trade or professional licence", "Bank statement or solvency", "Experience certificates", "Audited accounts", "Bid security", "Affidavit of not being blacklisted"];
function Documents() {
  const [docs, set] = useStored<Doc[]>("documents", USUAL.map((name) => ({ name, have: false, expires: "" })));
  const [name, setName] = useState("");
  const edit = (i: number, part: Partial<Doc>) => set(docs.map((d, n) => (n === i ? { ...d, ...part } : d)));
  const soon = docs.filter((d) => expiring(d.expires));
  return (<div className="card">
    <p><strong>{docs.filter((d) => d.have).length} of {docs.length} ready.</strong> Each tender asks for its own set, so check the notice.</p>
    {soon.length > 0 && <p role="status" className="msg bad">Expired or expiring within 30 days: {soon.map((d) => d.name).join(", ")}</p>}
    <table className="tool-table"><thead><tr><th>Ready</th><th>Document</th><th>Expires</th><th><span className="sr">Remove</span></th></tr></thead>
      <tbody>{docs.map((d, i) => <tr key={d.name}>
        <td><input type="checkbox" aria-label={`${d.name} is ready`} checked={d.have} onChange={(e) => edit(i, { have: e.target.checked })} style={{ width: 20 }} /></td>
        <td>{d.name}</td>
        <td><input type="date" aria-label={`${d.name} expiry date`} value={d.expires} onChange={(e) => edit(i, { expires: e.target.value })} /></td>
        <td><button type="button" className="ghost" aria-label={`Remove ${d.name}`} onClick={() => set(docs.filter((_, n) => n !== i))}>Remove</button></td></tr>)}</tbody></table>
    <p className="row"><input aria-label="Another document" value={name} onChange={(e) => setName(e.target.value)} placeholder="Another document" />
      <button type="button" onClick={() => { if (name.trim() && !docs.some((d) => d.name === name.trim())) { set([...docs, { name: name.trim(), have: false, expires: "" }]); setName(""); } }}>Add</button></p>
  </div>);
}

const ALL = { margin: Margin, quote: Quote, khata: Khata, stock: Stock, costing: Costing, commission: Commission, documents: Documents };
export function Calculator({ tool }: { tool: keyof typeof ALL }) { const Tool = ALL[tool]; return <Tool />; }
