"use client";
/** A plain notepad kept on this device. It saves as you type and can be taken away as a text file. */
import { useEffect, useState } from "react";

const KEY = "earnos:notes";
export const readNotes = () => { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } };
export const writeNotes = (text: string) => { try { localStorage.setItem(KEY, text); return true; } catch { return false; } };

export function Notepad() {
  const [text, setText] = useState<string | null>(null);
  const [said, setSaid] = useState("Saved on this device as you type");
  // eslint-disable-next-line react-hooks/set-state-in-effect -- notes live only in this browser
  useEffect(() => setText(readNotes()), []);
  if (text === null) return <p className="meta">Opening your notes…</p>;
  const keep = (next: string) => { setText(next); setSaid(writeNotes(next) ? "Saved on this device" : "This browser would not save. Copy your text before closing."); };
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text.replace(/\n/g, "\r\n")], { type: "text/plain;charset=utf-8" }));
    a.download = "notes.txt"; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <div className="notepad">
      <textarea aria-label="Your notes" value={text} onChange={(e) => keep(e.target.value)} placeholder="Start typing…" autoFocus />
      <p className="row">
        <button type="button" onClick={download} disabled={!text}>Save as a text file</button>
        <button type="button" className="ghost" onClick={() => void navigator.clipboard.writeText(text).then(() => setSaid("Copied"), () => setSaid("Could not copy"))} disabled={!text}>Copy</button>
        <button type="button" className="ghost" onClick={() => { if (window.confirm("Clear all your notes?")) keep(""); }} disabled={!text}>Clear</button>
        <span className="meta" role="status">{said}</span>
      </p>
    </div>
  );
}
