"use client";
import { useEffect, useState } from "react";
import type { Track } from "@/lib/desks";
import { total, ordered, finished, type Row } from "@/lib/tracker";
import { money } from "@/lib/calc";
import { cleanNumber, forWhatsApp } from "@/lib/phone";
import { today } from "@/lib/daybook";
import { Icon } from "./Icon";

const newId = () => Date.now();

export function Tracker({ slug, track }: { slug: string; track: Track }) {
  const key = `earnos:tracker:${slug}`;
  const [rows, setRows] = useState<Row[] | null>(null);
  const [f, setF] = useState<Record<string, string>>({});
  useEffect(() => {
    let kept: Row[] = [];
    try { const v = JSON.parse(localStorage.getItem(key) ?? "[]"); if (Array.isArray(v)) kept = v; } catch { /* unreadable: start empty */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the list lives only in this browser
    setRows(kept);
  }, [key]);
  if (!rows) return <p className="meta">Opening…</p>;
  const keep = (next: Row[]) => { setRows(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage full or private window */ } };
  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!f.name?.trim()) return;
    keep([{ id: newId(), values: f, stage: 0 }, ...rows!]); setF({});
  }
  const sum = total(rows, track), day = today();
  return (
    <section className="panel tracker">
      <h2>{track.title}{sum !== null && rows.length > 0 && <span className="meta">{track.total!.label}: <b>{money(sum)}</b></span>}</h2>
      <form className="quick-add" onSubmit={add}>
        {track.fields.map((x) => <label key={x.key}>{x.label}<input type={x.type ?? "text"} inputMode={x.type === "number" ? "decimal" : undefined} required={x.key === "name"} value={f[x.key] ?? ""} onChange={(e) => setF({ ...f, [x.key]: e.target.value })} /></label>)}
        <button type="submit"><Icon name="plus" size={16} />{track.add}</button>
      </form>
      {rows.length === 0 ? <p className="meta">Nothing here yet.</p> : <ul className="lines">{ordered(rows, track).map((r) => {
        const late = !finished(r, track) && !!r.values.due && r.values.due <= day, n = cleanNumber(r.values.phone);
        return (
          <li key={r.id} className={finished(r, track) ? "off" : ""}>
            <strong>{r.values.name}{r.values.what && <span className="meta">{r.values.what}</span>}</strong>
            {track.fields.filter((x) => x.type === "number" && r.values[x.key]).map((x) => <span key={x.key} className="meta">{x.label} <b>{money(Number(r.values[x.key]))}</b></span>)}
            {r.values.due && <span className={late ? "late" : "meta"}>{new Date(`${r.values.due}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>}
            <select aria-label={`Stage of ${r.values.name}`} value={r.stage} onChange={(e) => keep(rows.map((x) => (x.id === r.id ? { ...x, stage: Number(e.target.value) } : x)))}>{track.stages.map((s, i) => <option key={s} value={i}>{s}</option>)}</select>
            {n && <a className="btn ghost" href={`https://wa.me/${forWhatsApp(n)}`} target="_blank" rel="noopener noreferrer"><Icon name="chat" size={14} />WhatsApp</a>}
            <button type="button" className="ghost" onClick={() => keep(rows.filter((x) => x.id !== r.id))} aria-label={`Remove ${r.values.name}`}>Remove</button>
          </li>);
      })}</ul>}
    </section>
  );
}
