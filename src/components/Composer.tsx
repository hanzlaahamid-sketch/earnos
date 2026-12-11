"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/** The message box: Enter sends, Tab takes the grey suggestion, + attaches photos or videos. */
export function Composer({ suggestions, count, start, children }: { suggestions: string[]; count: number; start: string; children: React.ReactNode }) {
  const router = useRouter();
  const [text, setText] = useState(start);
  const [files, setFiles] = useState<File[]>([]);
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [refreshing, startRefresh] = useTransition();
  const list = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const busy = sent !== null || refreshing;

  // Predictive text: the first known request that continues what has been typed.
  const typed = text.toLowerCase();
  const guess = useMemo(() => (typed.length > 1 ? suggestions.find((s) => s.toLowerCase().startsWith(typed) && s.length > typed.length) ?? "" : ""), [typed, suggestions]);
  const related = useMemo(() => {
    const words = typed.split(/\s+/).filter((w) => w.length > 2);
    return (words.length ? suggestions.filter((s) => words.some((w) => s.toLowerCase().includes(w))) : suggestions).filter((s) => s !== text).slice(0, 4);
  }, [typed, text, suggestions]);

  useEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [count, busy]);

  async function send() {
    const message = text.trim();
    if (busy || (!message && !files.length)) return;
    const fd = new FormData();
    fd.set("message", message);
    files.forEach((f) => fd.append("files", f));
    setError(""); setSent(message || `${files.length} file${files.length > 1 ? "s" : ""}`); setText("");
    try {
      const r = (await (await fetch("/api/brain", { method: "POST", body: fd })).json()) as { ok: boolean; message: string };
      if (!r.ok) { setError(r.message); setText(message); }
      else { setFiles([]); if (picker.current) picker.current.value = ""; }
    } catch { setError("That did not go through. Try again."); setText(message); }
    startRefresh(() => { router.refresh(); setSent(null); });
  }

  return (<>
    <div className="messages" ref={list}>
    {children}
    {sent !== null && <div className="turn"><p className="said">{sent}</p><div className="answer"><div className="dots" role="status" aria-label="Thinking"><span /><span /><span /></div></div></div>}
    </div>
    <div className="composer">
      {!busy && <div className="suggest">{related.map((s) => <button key={s} type="button" onClick={() => setText(s)}>{s}</button>)}</div>}
      <div className="box">
        {files.length > 0 && <div className="tray">{files.map((f, i) => <span key={f.name + i}>{f.type.startsWith("video") ? "🎬" : "🖼"} {f.name}<button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}>✕</button></span>)}</div>}
        <div className="typing">
          <div className="ghost-text" aria-hidden="true"><span>{text}</span>{guess.slice(text.length)}</div>
          <textarea aria-label="Message the brain" rows={1} value={text} placeholder={text ? "" : "Ask anything, or tell me what to do…"}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Tab" && guess) { e.preventDefault(); setText(guess); }
              else if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); }
            }} />
        </div>
        <div className="tools">
          <label className="attach" title="Attach photos or videos">+<input id="chat-files" ref={picker} type="file" multiple accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm" onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 4))} /></label>
          <button type="button" className="send" onClick={() => void send()} disabled={busy || (!text.trim() && !files.length)}>{busy ? "…" : "Send"}</button>
        </div>
      </div>
      <p className="hint" aria-live="polite">{error || (guess ? "Press Tab to complete" : "Enter sends · Shift+Enter for a new line · Photos you ask about are sent to Google")}</p>
    </div>
  </>);
}
