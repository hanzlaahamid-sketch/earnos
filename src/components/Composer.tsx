"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { TempTurn } from "@/lib/brain/chats";
import { Mark } from "./Art";
import { Icon, type IconName } from "./Icon";
import { canListen, listen, speak, hush } from "./voice";
import { useBrainPrefs } from "./BrainBackdrop";
import { BrainCustomize } from "./BrainCustomize";
import { removeChat } from "@/app/earnos/work-actions";

/** The things Brain can do, one press to start; the words can be changed before sending. */
const TOOLS_AI: [label: string, icon: IconName, order: string][] = [
  ["Today", "today", "what should I do today"], ["Find jobs", "search", "find logo design jobs"], ["Find leads", "phone", "find dentists in Lahore and add them to my call list"],
  ["Write a post", "draft", "write a post about my services"], ["Make a picture", "image", "draw a modern office at night"], ["Make a plan", "bulb", "make me a plan"],
  ["Price a job", "money", "price a job: materials 5000, labour 3000, margin 20%"], ["Practise a deal", "chat", "practise negotiation about my website price"], ["Remind me", "bell", "remind me to call Ali tomorrow"],
];

/** What has been said since this chat was opened. */
function Turns({ turns, saved }: { turns: TempTurn[]; saved: string }) {
  return turns.map((t, i) => (
    <section key={i} className="turn">
      <p className="said">{t.command}</p>
      <div className="answer"><Mark size={30} /><div>
        <p style={{ whiteSpace: "pre-wrap" }}>{t.reply.text.replace(/\*\*/g, "")}</p>
        {t.reply.lines && <ul className="clean">{t.reply.lines.map((x, n) => <li key={n} style={{ whiteSpace: "pre-wrap" }}>{x}</li>)}</ul>}
        {!!t.records?.length && <ul className="clean">{t.records.map((r) => <li key={r.href}><Link href={r.href}>{r.title}</Link></li>)}</ul>}
        {/* eslint-disable-next-line @next/next/no-img-element -- remote pictures from many hosts */}
        {!!t.pictures?.length && <div className="said-media">{t.pictures.map((p) => <img key={p} src={p} alt="" referrerPolicy="no-referrer" />)}</div>}
        {t.reply.pick && <label htmlFor="chat-files" className="btn">Choose a photo or video</label>}
        {t.reply.media && <div className="said-media">{t.reply.media.map((m) => /\.(mp4|webm)$/.test(m)
          ? <video key={m} src={m} controls preload="metadata" />
          // eslint-disable-next-line @next/next/no-img-element -- the owner's own upload
          : <img key={m} src={m} alt="Attached" />)}</div>}
        {saved && (t.reply.draft || !!t.reply.pictures?.length) && <p className="row"><a href={saved}>Open this chat to publish</a></p>}
        {t.reply.actions && <p className="row">{t.reply.actions.map((x) => <a key={x.href} className="btn do" href={x.href} target={x.href.startsWith("https") ? "_blank" : undefined} rel="noopener noreferrer">{x.label}</a>)}</p>}
        {t.reply.links && <p className="row">{t.reply.links.map((x) => <Link key={x.href + x.label} href={x.href}>{x.label}</Link>)}</p>}
      </div></div>
    </section>));
}

/** The message box: Enter sends, Tab takes the grey suggestion, + attaches photos or videos. */
export function Composer({ chat, suggestions, count, start, children }: { chat: string; suggestions: string[]; count: number; start: string; children: React.ReactNode }) {
  const router = useRouter();
  // what the server drew when this chat was opened; a later, possibly older, copy must not replace it
  const [opened] = useState({ children, count });
  const [chatId, setChatId] = useState(chat);
  const [length, setLength] = useState("");
  const [language, setLanguage] = useState("");
  const [text, setText] = useState(start);
  const [files, setFiles] = useState<File[]>([]);
  const [sent, setSent] = useState<string | null>(null);
  const [turns, setTurns] = useState<TempTurn[]>([]);
  const [deep, setDeep] = useState(false);
  const [error, setError] = useState("");
  const [able, setAble] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [voice, setVoice] = useState(false);
  const [lang, setLang] = useState("en-US");
  const prefs = useBrainPrefs();
  const stopHearing = useRef<() => void>(() => {});
  const handsFree = useRef(false);
  const [, startRefresh] = useTransition();
  const list = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const busy = sent !== null;

  // Predictive text: the first known request that continues what has been typed.
  const typed = text.toLowerCase();
  const guess = useMemo(() => (typed.length > 1 ? suggestions.find((s) => s.toLowerCase().startsWith(typed) && s.length > typed.length) ?? "" : ""), [typed, suggestions]);
  const related = useMemo(() => {
    const words = typed.split(/\s+/).filter((w) => w.length > 2);
    return (words.length ? suggestions.filter((s) => words.some((w) => s.toLowerCase().includes(w))) : suggestions).filter((s) => s !== text).slice(0, 4);
  }, [typed, text, suggestions]);

  useEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [busy, turns]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows whether it can listen
    setAble(canListen());
    return () => { handsFree.current = false; stopHearing.current(); hush(); };
  }, []);

  /** Listen for one sentence and send it. In voice mode the reply is read out and listening starts again. */
  function talk() {
    hush(); setError(""); setHearing(true);
    stopHearing.current = listen(lang, setText, (said, problem) => {
      setHearing(false);
      if (problem) { setError(problem); handsFree.current = false; setVoice(false); return; }
      if (said) void send(said);
      else { handsFree.current = false; setVoice(false); }
    });
  }
  function toggleVoice() {
    const on = !voice;
    setVoice(on); handsFree.current = on;
    if (on) talk(); else { stopHearing.current(); hush(); setHearing(false); }
  }

  async function send(spoken?: string) {
    const message = (spoken ?? text).trim();
    if (busy || (!message && !files.length)) return;
    const fd = new FormData();
    fd.set("message", message);
    fd.set("chat", chatId);
    if (deep) fd.set("deep", "1");
    if (length) fd.set("length", length);
    if (language) fd.set("language", language);
    if (prefs.customPrompt.trim()) fd.set("custom", prefs.customPrompt.trim());
    if (chat === "temp") fd.set("history", JSON.stringify(turns.slice(-6).map(({ command, reply }) => ({ command, reply }))));
    files.forEach((f) => fd.append("files", f));
    setError(""); setSent(message || `${files.length} file${files.length > 1 ? "s" : ""}`); setText("");
    try {
      const r = (await (await fetch("/api/brain", { method: "POST", body: fd })).json()) as { ok: boolean; message: string; chat?: number; turns?: TempTurn[]; warning?: string };
      if (!r.ok) { setError(r.message); setText(message); }
      else {
        setFiles([]); if (picker.current) picker.current.value = "";
        const answers = r.turns ?? [];
        setTurns((old) => [...old, ...answers]);
        if (chat !== "temp" && r.chat !== undefined) setChatId(String(r.chat));
        if (r.warning) setError(r.warning);
        const last = answers.at(-1)?.reply;
        if (handsFree.current && last) speak([last.text, ...(last.lines ?? []).slice(0, 3)].join(". "), lang, () => { if (handsFree.current) talk(); });
      }
    } catch { setError("That did not go through. Try again."); setText(message); }
    setSent(null);
    // only the list of chats needs to catch up
    if (chat !== "temp") startRefresh(() => router.refresh());
  }

  return (<>
    <div className="messages" ref={list}>
    {/* the welcome text gives way once something has been said; saved messages stay */}
    {!(opened.count === 0 && (turns.length > 0 || sent !== null)) && opened.children}
    <Turns turns={turns} saved={chat === "temp" || !/^\d+$/.test(chatId) ? "" : `/earnos/brain?chat=${chatId}`} />
    {sent !== null && <div className="turn"><p className="said">{sent}</p><div className="answer"><div className="dots" role="status" aria-label="Thinking"><span /><span /><span /></div></div></div>}
    </div>
    <div className="composer">
      {!busy && !text && <div className="suggest">{TOOLS_AI.map(([label, icon, order]) => <button key={label} type="button" onClick={() => { setText(order); box.current?.focus(); }}><Icon name={icon} size={15} />{label}</button>)}</div>}
      {!busy && typed.length > 1 && <div className="suggest">{related.map((s) => <button key={s} type="button" onClick={() => setText(s)}>{s}</button>)}</div>}
      <div className="box">
        {files.length > 0 && <div className="tray">{files.map((f, i) => <span key={f.name + i}><Icon name={f.type.startsWith("video") ? "video" : "image"} size={16} />{f.name}<button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><Icon name="close" size={14} /></button></span>)}</div>}
        <div className="typing">
          <div className="ghost-text" aria-hidden="true"><span>{text}</span>{guess.slice(text.length)}</div>
          <textarea ref={box} aria-label="Message the brain" rows={1} value={text} placeholder={text ? "" : "Ask anything, or tell me what to do…"}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              const takes = e.key === "Tab" || (e.key === "ArrowRight" && (e.ctrlKey || e.metaKey) && e.currentTarget.selectionStart === text.length);
              if (takes && guess) { e.preventDefault(); setText(guess); }
              else if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); }
            }} />
        </div>
        <div className="tools">
          <label className="attach" title="Attach photos or videos"><Icon name="clip" size={20} /><input id="chat-files" ref={picker} type="file" multiple accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm" onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 4))} /></label>
          {able && <button type="button" className="voice" aria-pressed={voice} aria-label="Talk to Brain" onClick={toggleVoice} title="Talk to Brain and hear the answer"><Icon name="mic" size={20} />{hearing ? "Listening" : voice ? "Voice on" : ""}</button>}
          {able && voice && <select className="voice-lang" aria-label="Spoken language" value={lang} onChange={(e) => setLang(e.target.value)}><option value="en-US">English</option><option value="en-PK">English (PK)</option><option value="ur-PK">اردو</option></select>}
          <select className="pick-ai" aria-label="Model" value={deep ? "smart" : "fast"} onChange={(e) => setDeep(e.target.value === "smart")}><option value="fast">Fast model</option><option value="smart">Smarter model</option></select>
          <select className="pick-ai" aria-label="Answer length" value={length} onChange={(e) => setLength(e.target.value)}><option value="">Normal answer</option><option value="short">Short answer</option><option value="long">Detailed answer</option></select>
          <select className="pick-ai" aria-label="Answer language" value={language} onChange={(e) => setLanguage(e.target.value)}><option value="">Same language</option><option value="english">English</option><option value="roman">Roman Urdu</option><option value="urdu">اردو</option></select>
          <BrainCustomize
            clearLabel={chat !== "temp" && /^\d+$/.test(chatId) ? "Delete this chat" : "Clear chat"}
            onClearChat={() => {
              if (chat !== "temp" && /^\d+$/.test(chatId)) {
                void removeChat(Number(chatId)).then(() => router.push("/earnos/brain?chat=new"));
              } else {
                setTurns([]);
              }
            }}
          />
          <button type="button" className="send" aria-label="Send" onClick={() => void send()} disabled={busy || (!text.trim() && !files.length)}><Icon name="send" size={20} /></button>
        </div>
      </div>
      <p className="hint" aria-live="polite">{error || (guess ? "Press Tab or Ctrl + right arrow to complete" : files.length ? "Photos you ask about are sent to Google" : "")}</p>
    </div>
  </>);
}
