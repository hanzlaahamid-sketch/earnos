"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadPrefs, storePrefs, type Added } from "@/lib/prefs";
import { Icon } from "./Icon";

/** The channels in this feed: hide one, bring it back, or add any YouTube channel. */
export function Channels({ channels, hidden, added, open }: { channels: Added[]; hidden: string[]; added: string[]; open?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  function toggle(c: Added) {
    const p = loadPrefs();
    if (added.includes(c.id)) storePrefs({ ...p, added: p.added.filter((a) => a.id !== c.id) });
    else storePrefs({ ...p, hidden: p.hidden.includes(c.id) ? p.hidden.filter((x) => x !== c.id) : [...p.hidden, c.id] });
    router.refresh();
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setNote("");
    try {
      const r = (await (await fetch(`/api/channel?q=${encodeURIComponent(q)}`)).json()) as { ok: boolean; message?: string; id?: string; name?: string };
      if (!r.ok || !r.id || !r.name) setNote(r.message ?? "That did not work.");
      else {
        const p = loadPrefs();
        storePrefs({ ...p, hidden: p.hidden.filter((x) => x !== r.id), added: [...p.added.filter((a) => a.id !== r.id), { id: r.id, name: r.name }] });
        setQ(""); setNote(`${r.name} is in your feed.`); router.refresh();
      }
    } catch { setNote("That did not work. Try again."); }
    setBusy(false);
  }
  return (
    <details className="panel channels" open={open}>
      <summary>Your channels<Icon name="chevron" size={14} /></summary>
      <form className="row" onSubmit={add}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Add a YouTube channel: @name or link" aria-label="YouTube channel to add" />
        <button disabled={busy || !q.trim()}>{busy ? "Looking…" : "Add"}</button>
      </form>
      <p className="meta" aria-live="polite">{note}</p>
      <ul>{channels.map((c) => <li key={c.id}>
        <span className={hidden.includes(c.id) ? "off" : ""}>{c.name}</span>
        <button type="button" className="ghost" onClick={() => toggle(c)}>{added.includes(c.id) ? "Remove" : hidden.includes(c.id) ? "Show" : "Hide"}</button>
      </li>)}</ul>
    </details>
  );
}
