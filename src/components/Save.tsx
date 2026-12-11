"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export interface SavedTender { id: number; title: string; closes: string | null }
const KEY = "saved-tenders";
const read = (): SavedTender[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
const write = (v: SavedTender[]) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private window: saving is simply not kept */ } };

/** Visitors keep tenders in their own browser; no account, nothing sent to us. */
export function SaveButton({ tender }: { tender: SavedTender }) {
  const [on, setOn] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- what is saved only exists in the browser
  useEffect(() => setOn(read().some((t) => t.id === tender.id)), [tender.id]);
  const toggle = () => { const rest = read().filter((t) => t.id !== tender.id); write(on ? rest : [tender, ...rest].slice(0, 100)); setOn(!on); };
  return <button type="button" className="save" aria-pressed={on} onClick={toggle}>{on ? "★ Saved" : "☆ Save"}</button>;
}

export function SavedList() {
  const [list, setList] = useState<SavedTender[] | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- what is saved only exists in the browser
  useEffect(() => setList(read().sort((a, b) => String(a.closes).localeCompare(String(b.closes)))), []);
  if (!list) return <p className="meta">Loading…</p>;
  if (!list.length) return <div className="card empty">Nothing saved yet. Open a tender and press ☆ Save. <Link href="/opportunities">Browse tenders</Link></div>;
  const remove = (id: number) => { const next = list.filter((t) => t.id !== id); write(next); setList(next); };
  return <div className="grid">{list.map((t) => (
    <div className="card row between" key={t.id}>
      <div><Link href={`/opportunities/${t.id}`}><strong>{t.title}</strong></Link><div className="meta">{t.closes ? `Closes ${new Date(t.closes).toLocaleDateString("en-GB", { dateStyle: "medium" })}` : "No closing date"}</div></div>
      <button type="button" className="ghost" onClick={() => remove(t.id)}>Remove</button>
    </div>))}</div>;
}
