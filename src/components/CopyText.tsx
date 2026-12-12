"use client";
import { useState } from "react";

/** A message you edit, then copy and send yourself. */
export function CopyText({ text }: { text: string }) {
  const [value, setValue] = useState(text);
  const [copied, setCopied] = useState(false);
  return (
    <div className="card">
      <textarea aria-label="Message" rows={3} value={value} onChange={(e) => { setValue(e.target.value); setCopied(false); }} style={{ width: "100%" }} />
      <p className="row">
        <button type="button" onClick={() => void navigator.clipboard.writeText(value).then(() => setCopied(true))}>{copied ? "Copied" : "Copy"}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(value)}`} target="_blank" rel="noopener noreferrer">Open in WhatsApp</a>
        <span className="meta">Fill in the parts in [brackets] first.</span>
      </p>
    </div>
  );
}
