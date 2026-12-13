"use client";
import { useState } from "react";

export function NoticeForm() {
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const r = (await (await fetch("/api/notice", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) })).json()) as { ok: boolean; message?: string };
    setNote(r.ok ? "Sent. It pops up for visitors." : (r.message ?? "Not sent."));
    if (r.ok) setText("");
  }
  return (
    <form className="panel" onSubmit={send}>
      <label>A notice that pops up for every visitor<input className="wide" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder="New: the day book is here" /></label>
      <p className="row" style={{ marginBottom: 0 }}><button type="submit" disabled={!text.trim()}>Send notice</button><span className="msg" role="status">{note}</span></p>
    </form>
  );
}
