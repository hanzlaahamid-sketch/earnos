"use client";
/** Everything this site keeps in your browser: take it with you, bring it back, or wipe it. Also reading comfort. */
import { useEffect, useState } from "react";

const mine = (k: string) => k.startsWith("earnos:") || k === "saved-tenders";
const keys = () => Object.keys(localStorage).filter(mine);

interface Install extends Event { prompt(): Promise<void> }

export function YourData() {
  const [count, setCount] = useState(0);
  const [note, setNote] = useState("");
  const [size, setSize] = useState("normal");
  const [still, setStill] = useState(false);
  const [install, setInstall] = useState<Install | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- all of this lives in the browser
    setCount(keys().length);
    setSize(localStorage.getItem("pref:size") ?? "normal");
    setStill(localStorage.getItem("pref:still") === "1");
    const ready = (e: Event) => { e.preventDefault(); setInstall(e as Install); };
    window.addEventListener("beforeinstallprompt", ready);
    return () => window.removeEventListener("beforeinstallprompt", ready);
  }, []);

  function download() {
    const data = Object.fromEntries(keys().map((k) => [k, localStorage.getItem(k)]));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = "earnos-my-data.json"; a.click(); URL.revokeObjectURL(a.href);
  }
  async function restore(file: File | undefined) {
    if (!file) return;
    try {
      const data = JSON.parse((await file.text()).slice(0, 2_000_000)) as Record<string, unknown>;
      // only this site's own entries are accepted from a file
      const entries = Object.entries(data).filter(([k, v]) => mine(k) && typeof v === "string");
      for (const [k, v] of entries) localStorage.setItem(k, v as string);
      setCount(keys().length); setNote(`Restored ${entries.length} ${entries.length === 1 ? "list" : "lists"}.`);
    } catch { setNote("That file could not be read."); }
  }
  const wipe = () => { if (!window.confirm("Delete everything this site keeps in this browser?")) return; keys().forEach((k) => localStorage.removeItem(k)); setCount(0); setNote("Deleted."); };
  const prefer = (nextSize: string, nextStill: boolean) => {
    setSize(nextSize); setStill(nextStill);
    localStorage.setItem("pref:size", nextSize); localStorage.setItem("pref:still", nextStill ? "1" : "0");
    document.documentElement.dataset.size = nextSize; document.documentElement.dataset.still = nextStill ? "1" : "0";
  };

  return (<>
    <h2>Your lists</h2>
    <div className="card">
      <p>{count ? `${count} kept in this browser: saved tenders, khata, stock and the rest.` : "Nothing is kept in this browser yet."}</p>
      <p className="row"><button type="button" onClick={download} disabled={!count}>Download a copy</button>
        <label className="btn ghost">Restore from a copy<input type="file" accept="application/json" className="sr" onChange={(e) => void restore(e.target.files?.[0])} /></label>
        <button type="button" className="ghost" onClick={wipe} disabled={!count}>Delete everything</button></p>
      {note && <p role="status" className="msg">{note}</p>}
      <p className="meta">To move to another phone or computer, download a copy here and restore it there.</p>
    </div>
    <h2>Reading comfort</h2>
    <div className="card tool-grid">
      <label className="tool-field">Text size<select value={size} onChange={(e) => prefer(e.target.value, still)}><option value="normal">Normal</option><option value="large">Large</option><option value="larger">Larger</option></select></label>
      <label className="pick"><input type="checkbox" checked={still} onChange={(e) => prefer(size, e.target.checked)} /> Stop moving things</label>
    </div>
    <h2>Install on this device</h2>
    <div className="card">{install
      ? <button type="button" onClick={() => void install.prompt()}>Install EarnOS</button>
      : <p className="meta">On Android Chrome open the ⋮ menu and choose <strong>Add to Home screen</strong>. On iPhone Safari press Share, then <strong>Add to Home Screen</strong>. On a computer, look for the install icon in the address bar.</p>}</div>
  </>);
}
