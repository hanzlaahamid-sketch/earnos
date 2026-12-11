"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { TempTurn } from "@/lib/brain/chats";
import { Mark } from "./Art";
import { Icon } from "./Icon";

/** What was said in a temporary chat. It lives only in this open page. */
function Temporary({ turns }: { turns: TempTurn[] }) {
  return turns.map((t, i) => (
    <section key={i} className="turn">
      <p className="said">{t.command}</p>
      <div className="answer"><Mark size={30} /><div>
        <p style={{ whiteSpace: "pre-wrap" }}>{t.reply.text.replace(/\*\*/g, "")}</p>
        {t.reply.lines && <ul className="clean">{t.reply.lines.map((x, n) => <li key={n} style={{ whiteSpace: "pre-wrap" }}>{x}</li>)}</ul>}
        {!!t.records?.length && <ul className="clean">{t.records.map((r) => <li key={r.href}><Link href={r.href}>{r.title}</Link></li>)}</ul>}
        {/* eslint-disable-next-line @next/next/no-img-element -- remote pictures from many hosts */}
        {!!t.pictures?.length && <div className="said-media">{t.pictures.map((p) => <img key={p} src={p} alt="" referrerPolicy="no-referrer" />)}</div>}
        {t.reply.links && <p className="row">{t.reply.links.map((x) => <Link key={x.href + x.label} href={x.href}>{x.label}</Link>)}</p>}
      </div></div>
    </section>));
}

/** The message box: Enter sends, Tab takes the grey suggestion, + attaches photos or videos. */
export function Composer({ chat, suggestions, count, start, children }: { chat: string; suggestions: string[]; count: number; start: string; children: React.ReactNode }) {
  const router = useRouter();
  const [text, setText] = useState(start);
  const [files, setFiles] = useState<File[]>([]);
  const [sent, setSent] = useState<string | null>(null);
  const [temp, setTemp] = useState<TempTurn[]>([]);
  const [fresh, setFresh] = useState<TempTurn[]>([]);
  const [deep, setDeep] = useState(false);
  const [error, setError] = useState("");
  const [, startRefresh] = useTransition();
  const list = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const busy = sent !== null;

  // Predictive text: the first known request that continues what has been typed.
  const typed = text.toLowerCase();
  const guess = useMemo(() => (typed.length > 1 ? suggestions.find((s) => s.toLowerCase().startsWith(typed) && s.length > typed.length) ?? "" : ""), [typed, suggestions]);
  const related = useMemo(() => {
    const words = typed.split(/\s+/).filter((w) => w.length > 2);
    return (words.length ? suggestions.filter((s) => words.some((w) => s.toLowerCase().includes(w))) : suggestions).filter((s) => s !== text).slice(0, 4);
  }, [typed, text, suggestions]);

  useEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [count, busy, temp, fresh]);

  async function send() {
    const message = text.trim();
    if (busy || (!message && !files.length)) return;
    const fd = new FormData();
    fd.set("message", message);
    fd.set("chat", chat);
    if (deep) fd.set("deep", "1");
    if (chat === "temp") fd.set("history", JSON.stringify(temp.slice(-6).map(({ command, reply }) => ({ command, reply }))));
    files.forEach((f) => fd.append("files", f));
    setError(""); setSent(message || `${files.length} file${files.length > 1 ? "s" : ""}`); setText("");
    let opened = "";
    try {
      const r = (await (await fetch("/api/brain", { method: "POST", body: fd })).json()) as { ok: boolean; message: string; chat?: number; turns?: TempTurn[]; warning?: string };
      if (!r.ok) { setError(r.message); setText(message); }
      else {
        setFiles([]); if (picker.current) picker.current.value = "";
        // show the answer straight away; the saved chat list catches up behind it
        const turns = r.turns ?? [];
        if (chat === "temp") setTemp((old) => [...old, ...turns]); else setFresh(turns);
        if (r.warning) setError(r.warning);
        if (chat === "new") opened = String(r.chat);
      }
    } catch { setError("That did not go through. Try again."); setText(message); }
    setSent(null);
    if (chat !== "temp") startRefresh(() => { if (opened) router.replace(`/earnos/brain?chat=${opened}`); else router.refresh(); setFresh([]); });
    else router.refresh();
  }

  return (<>
    <div className="messages" ref={list}>
    {/* the welcome text gives way once something has been said; saved messages stay */}
    {!(count === 0 && (temp.length > 0 || fresh.length > 0 || sent !== null)) && children}
    <Temporary turns={temp.length ? temp : fresh} />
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
          <label className="attach" title="Attach photos or videos"><Icon name="clip" size={20} /><input id="chat-files" ref={picker} type="file" multiple accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm" onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 4))} /></label>
          <button type="button" className="deep" aria-pressed={deep} onClick={() => setDeep(!deep)} title="Slower, with a stronger model"><Icon name="bulb" size={18} />Think harder</button>
          <button type="button" className="send" onClick={() => void send()} disabled={busy || (!text.trim() && !files.length)}>{busy ? "…" : <><Icon name="send" />Send</>}</button>
        </div>
      </div>
      <p className="hint" aria-live="polite">{error || (guess ? "Press Tab to complete" : "Enter sends · Shift+Enter for a new line · Photos you ask about are sent to Google")}</p>
    </div>
  </>);
}
