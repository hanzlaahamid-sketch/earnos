"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Message, Conversation, Profile } from "@/lib/inbox";
import { Icon } from "./Icon";

const when = (at: number) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const Face = ({ name, colour }: { name: string; colour: string }) => <i className="face" style={{ background: colour }} aria-hidden="true">{name[0]?.toUpperCase()}</i>;
const post = async (url: string, body: unknown) => (await (await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).json()) as { ok: boolean; message?: string };

/** Your conversations on one side, the open one on the other. Refreshes itself while you look at it. */
export function Inbox() {
  const [chats, setChats] = useState<Conversation[]>([]);
  const [open, setOpen] = useState<Profile | Conversation | null>(null);
  const [me, setMe] = useState("");
  const [list, setList] = useState<Message[]>([]);
  const [found, setFound] = useState<Profile[] | null>(null);
  const [q, setQ] = useState("");
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [allowed, setAllowed] = useState("unknown");
  const end = useRef<HTMLDivElement>(null);
  const other = open ? ("with" in open ? open.with : open.id) : "";

  const load = useCallback(async () => {
    try {
      const r = (await (await fetch(`/api/inbox${other ? `?with=${other}` : ""}`)).json()) as { ok: boolean; message?: string; me?: string; conversations?: Conversation[]; messages?: Message[] };
      if (!r.ok) return setNote(r.message ?? "Could not read messages.");
      if (r.me) setMe(r.me);
      if (r.conversations) setChats(r.conversations);
      if (r.messages) setList(r.messages);
    } catch { setNote("No connection just now."); }
  }, [other]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- messages come from the server
    void load();
    const t = setInterval(() => { if (document.visibilityState === "visible") void load(); }, 12_000);
    return () => clearInterval(t);
  }, [load]);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [list.length]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows
  useEffect(() => { setAllowed(typeof Notification === "undefined" ? "none" : Notification.permission); }, []);

  const pick = (p: Profile | Conversation | null) => { setOpen(p); setList([]); setNote(""); setFound(null); };
  async function search(e: React.FormEvent) {
    e.preventDefault();
    const r = (await (await fetch(`/api/inbox?people=${encodeURIComponent(q)}`)).json()) as { people?: Profile[] };
    setFound(r.people ?? []);
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const r = await post("/api/inbox", { to: other, text });
    if (!r.ok) return setNote(r.message ?? "Not sent.");
    setText(""); setNote(""); await load();
  }
  async function block(on: boolean) {
    const r = await post("/api/inbox", { to: other, block: on });
    setNote(r.ok ? (on ? "Blocked. They can no longer message you." : "Unblocked.") : (r.message ?? "That did not work."));
    if (r.ok && open && "with" in open) setOpen({ ...open, blocked: on });
  }
  const blocked = !!open && "blocked" in open && open.blocked;

  return (
    <div className="inbox two">
      <div className="panel side-list">
        <form className="row" onSubmit={search}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find people" aria-label="Find people" style={{ flex: 1, minWidth: 0 }} /><button className="ghost">Find</button></form>
        {found && <ul className="threads">{found.length === 0 && <li className="meta">Nobody by that name is listed.</li>}{found.map((p) => <li key={p.id}><button type="button" onClick={() => pick(p)}><Face name={p.name} colour={p.colour} /><strong>{p.name}</strong><span>{p.about}</span></button></li>)}</ul>}
        <ul className="threads">{chats.length === 0 && !found && <li className="meta">No messages yet. Press Find to see who you can write to.</li>}{chats.map((c) => <li key={c.with}>
          <button type="button" aria-current={other === c.with ? "true" : undefined} onClick={() => pick(c)}><Face name={c.name} colour={c.colour} /><strong>{c.name}</strong><span>{c.mine ? "You: " : ""}{c.last}</span><em>{when(c.at)}</em></button></li>)}</ul>
      </div>
      <section className="panel talk">
        {!open ? <p className="meta">Choose a conversation.</p> : <>
          <p className="row between" style={{ margin: 0 }}><strong>{open.name}</strong><button type="button" className="ghost" onClick={() => void block(!blocked)}>{blocked ? "Unblock" : "Block"}</button></p>
          <div className="bubbles">
            {list.length === 0 && <p className="meta">Say hello.</p>}
            {list.map((m, i) => <div key={`${m.at}-${i}`} className={m.from === me ? "bubble out" : "bubble in"}><p className="text">{m.text}</p><span className="meta">{when(m.at)}</span></div>)}
            <div ref={end} />
          </div>
          <form className="row" onSubmit={send}>
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Type a message" aria-label="Message" style={{ flex: 1 }} />
            <button type="submit" disabled={!text.trim()}><Icon name="send" size={16} />Send</button>
          </form>
        </>}
        <p className="msg" role="status">{note}</p>
        {allowed === "default" && <p className="row"><button type="button" className="ghost" onClick={() => void Notification.requestPermission().then(setAllowed)}><Icon name="bell" size={16} />Turn on pop-ups</button></p>}
      </section>
    </div>
  );
}
