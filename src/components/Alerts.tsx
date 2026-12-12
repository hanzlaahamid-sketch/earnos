"use client";
/** Saved searches kept in this browser. "New" means first seen since the visitor last marked the search as read. */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

interface Alert { id: number; q: string; category: string; since: string }
interface Found { id: number; title: string; issuer: string | null; closes: string | null }
const KEY = "earnos:alerts";
const read = (): Alert[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
const query = (a: { q: string; category: string }, extra: Record<string, string> = {}) => new URLSearchParams(Object.entries({ q: a.q, category: a.category, ...extra }).filter(([, v]) => v)).toString();

export function Alerts({ categories, country }: { categories: string[]; country: string }) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [found, setFound] = useState<Record<number, Found[]>>({});
  const [f, setF] = useState({ q: "", category: "" });
  const check = useCallback(async (list: Alert[]) => {
    const out: Record<number, Found[]> = {};
    for (const a of list) {
      try { out[a.id] = ((await (await fetch(`/api/tenders?${query(a, { since: a.since })}`)).json()) as { tenders: Found[] }).tenders; } catch { out[a.id] = []; }
    }
    setFound(out);
  }, []);
  const keep = (list: Alert[]) => { setAlerts(list); try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private window */ } };
  // eslint-disable-next-line react-hooks/set-state-in-effect -- saved searches exist only in the browser
  useEffect(() => { const list = read(); setAlerts(list); void check(list); }, [check]);

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!f.q.trim() && !f.category) return;
    // a week back, so there is something to see at once
    const next = [...alerts, { id: Date.now(), q: f.q.trim(), category: f.category, since: new Date(Date.now() - 7 * 86_400_000).toISOString() }].slice(-10);
    keep(next); setF({ q: "", category: "" }); void check(next);
  }
  const seen = (id: number) => { keep(alerts.map((a) => (a.id === id ? { ...a, since: new Date().toISOString() } : a))); setFound({ ...found, [id]: [] }); };

  return (<>
    <form className="card tool-grid" onSubmit={add}>
      <label className="tool-field">Words<input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="road, school, supply…" /></label>
      <label className="tool-field">Kind<select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="">Any</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
      <button>Save this search</button>
    </form>
    {alerts.length === 0 && <p className="meta">Nothing saved yet. Saved searches stay in this browser.</p>}
    {alerts.map((a) => (
      <section key={a.id} className="card">
        <div className="row between">
          <h2 style={{ margin: 0 }}>{[a.q, a.category].filter(Boolean).join(" · ")}</h2>
          <span className="badge">{found[a.id] ? `${found[a.id].length} new` : "Checking…"}</span>
        </div>
        <ul className="clean">{(found[a.id] ?? []).map((t) => <li key={t.id}><Link href={`/opportunities/${t.id}`}>{t.title}</Link> <span className="meta">{t.issuer}{t.closes ? ` · closes ${t.closes.slice(0, 10)}` : ""}</span></li>)}</ul>
        <p className="row">
          <button type="button" className="ghost" onClick={() => seen(a.id)}>Mark as read</button>
          <a href={`/feed.xml?${query(a, { country })}`}>RSS feed</a>
          <button type="button" className="ghost" onClick={() => keep(alerts.filter((x) => x.id !== a.id))}>Remove</button>
        </p>
      </section>))}
  </>);
}
