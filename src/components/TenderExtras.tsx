"use client";
import { useEffect, useState } from "react";
import { speak, hush, canSpeak } from "./voice";

/** Share, read aloud, and remembering what was opened (in this browser only). */
export function TenderExtras({ id, title, summary }: { id: number; title: string; summary: string }) {
  const [said, setSaid] = useState("");
  const [reading, setReading] = useState(false);
  const [able, setAble] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows whether it can speak
    setAble(canSpeak());
    try {
      const rest = (JSON.parse(localStorage.getItem("earnos:recent") ?? "[]") as { id: number }[]).filter((x) => x.id !== id);
      localStorage.setItem("earnos:recent", JSON.stringify([{ id, title }, ...rest].slice(0, 8)));
    } catch { /* private window */ }
    return hush;
  }, [id, title]);
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); setSaid("Link copied"); }
    } catch { /* the share sheet was closed */ }
  }
  const read = () => { if (reading) { hush(); setReading(false); return; } setReading(true); speak(`${title}. ${summary}`, "en-GB", () => setReading(false)); };
  return (<>
    <button type="button" className="ghost" onClick={() => void share()}>{said || "Share"}</button>
    {able && <button type="button" className="ghost" onClick={read} aria-pressed={reading}>{reading ? "Stop reading" : "Read aloud"}</button>}
  </>);
}

export function Recent() {
  const [list, setList] = useState<{ id: number; title: string }[]>([]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- kept in the browser only
    try { setList(JSON.parse(localStorage.getItem("earnos:recent") ?? "[]")); } catch { setList([]); }
  }, []);
  if (!list.length) return null;
  return <><h2>Recently viewed</h2><ul className="clean">{list.map((t) => <li key={t.id}><a href={`/opportunities/${t.id}`}>{t.title}</a></li>)}</ul></>;
}
