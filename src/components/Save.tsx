"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { csv } from "@/lib/calc";
import { Icon } from "./Icon";

export interface SavedTender { id: number; title: string; closes: string | null; stage?: string }
const KEY = "saved-tenders";
const STAGES = ["Shortlisted", "Preparing", "Submitted", "Won", "Lost"];
const read = (): SavedTender[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
const write = (v: SavedTender[]) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private window: saving is simply not kept */ } };

/** Visitors keep tenders in their own browser; no account, nothing sent to us. */
export function SaveButton({ tender }: { tender: SavedTender }) {
  const [on, setOn] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- what is saved only exists in the browser
  useEffect(() => setOn(read().some((t) => t.id === tender.id)), [tender.id]);
  const toggle = () => { const rest = read().filter((t) => t.id !== tender.id); write(on ? rest : [tender, ...rest].slice(0, 100)); setOn(!on); };
  return <button type="button" className="save" aria-pressed={on} onClick={toggle}><Icon name={on ? "check" : "bookmark"} />{on ? "Saved" : "Save"}</button>;
}

export function SavedList() {
  const [list, setList] = useState<SavedTender[] | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- what is saved only exists in the browser
  useEffect(() => setList(read().sort((a, b) => String(a.closes).localeCompare(String(b.closes)))), []);
  if (!list) return <p className="meta">Loading…</p>;
  if (!list.length) return <div className="card empty">Nothing saved yet. Open a tender and press Save. <Link href="/opportunities">Browse tenders</Link></div>;
  const keep = (next: SavedTender[]) => { write(next); setList(next); };
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv([["Tender", "Closes", "Stage", "Link"], ...list.map((t) => [t.title, t.closes?.slice(0, 10) ?? "", t.stage ?? STAGES[0], `${window.location.origin}/opportunities/${t.id}`])])], { type: "text/csv;charset=utf-8" }));
    a.download = "saved-tenders.csv"; a.click(); URL.revokeObjectURL(a.href);
  };
  const open = list.filter((t) => t.stage !== "Lost").slice(0, 4).map((t) => t.id).join(",");
  // two bids due the same day is worth knowing early
  const days = list.filter((t) => t.closes && t.stage !== "Lost").map((t) => t.closes!.slice(0, 10));
  const clashes = [...new Set(days.filter((x, n) => days.indexOf(x) !== n))];
  return (<>
    {clashes.length > 0 && <p role="status" className="notice">More than one saved tender closes on {clashes.join(", ")}. Plan to finish one early.</p>}
    <p className="row">
      {list.length > 1 && <Link className="btn" href={`/compare?ids=${open}`}>Compare the first {Math.min(4, list.length)}</Link>}
      <button type="button" className="ghost" onClick={download}>Download as spreadsheet</button>
    </p>
    <div className="grid">{list.map((t) => (
      <div className="card row between" key={t.id}>
        <div><Link href={`/opportunities/${t.id}`}><strong>{t.title}</strong></Link><div className="meta">{t.closes ? `Closes ${new Date(t.closes).toLocaleDateString("en-GB", { dateStyle: "medium" })}` : "No closing date"}</div></div>
        <div className="row">
          <label className="sr" htmlFor={`stage-${t.id}`}>Stage</label>
          <select id={`stage-${t.id}`} value={t.stage ?? STAGES[0]} onChange={(e) => keep(list.map((x) => (x.id === t.id ? { ...x, stage: e.target.value } : x)))}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
          <button type="button" className="ghost" onClick={() => keep(list.filter((x) => x.id !== t.id))}>Remove</button>
        </div>
      </div>))}</div>
  </>);
}
