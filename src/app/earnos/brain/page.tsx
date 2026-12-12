import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { aiName } from "@/lib/brain/ai";
import type { Reply } from "@/lib/brain/run";
import { libraryItems, getPost } from "@/lib/library";
import { getOpportunity } from "@/lib/queries";
import { ActionForm } from "@/components/ActionForm";
import { Composer } from "@/components/Composer";
import { OppCard } from "@/components/ui";
import { Mark } from "@/components/Art";
import { Icon } from "@/components/Icon";
import { listChats } from "@/lib/brain/chats";
import { publishItem, publishPost } from "../work-actions";
export const dynamic = "force-dynamic";

const STARTERS = [
  "what should I do today", "find logo design jobs", "find dentists in Lahore and add them to my call list and write messages",
  "write bids for those jobs", "write a post about my services", "write a blog about getting your first client", "check everything",
  "show my posts", "i am a shopkeeper", "what is in demand", "what should i bid on", "who should i call", "good morning", "my goal is 50000 this month", "make me a plan", "practise negotiation about my website price", "price a job: materials 5000, labour 3000, margin 20%", "call 03001234567", "directions to Liberty Market Lahore", "how much did i earn this month", "margin if i buy at 80 and sell at 100", "draw a modern office at night", "show connectors", "share latest post to telegram", "what are the website features and defects", "change headline to Find real work near you", "change announcement to We are open for new projects", "remove announcement",
  "remember that I design logos", "what do you remember", "every morning find logo design jobs", "show road tenders",
  "find free pictures of mosques", "remind me to call Ali tomorrow", "I received 5000 from Ali", "make ways to bring traffic",
];

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; chat?: string }> }) {
  await requireOwner();
  const { q, chat } = await searchParams;
  const db = getDb(); const ai = aiName();
  const chats = listChats();
  // a given order (?q=) starts fresh; otherwise the most recent chat opens
  const current = chat === "temp" || chat === "new" ? chat : chat && /^-?\d+$/.test(chat) ? chat : q ? "new" : String(chats[0]?.id ?? "new");
  const log = current === "temp" || current === "new" ? [] : (db.prepare("SELECT * FROM brain_log WHERE chat_id=? ORDER BY id DESC LIMIT 40").all(Number(current)) as unknown as { id: number; command: string; reply: string }[]).reverse();
  const routines = !!db.prepare("SELECT 1 FROM brain_log WHERE chat_id=-1 LIMIT 1").get();
  // the owner's own past requests come first in the predictions
  const past = (db.prepare("SELECT command FROM brain_log GROUP BY command ORDER BY MAX(id) DESC LIMIT 30").all() as { command: string }[]).map((r) => r.command).filter((c) => c !== "(attachment)");
  const suggestions = [...new Set([...past, ...STARTERS])];
  return (
    <div className="chat-shell">
      <h1 className="sr">Brain</h1>
      <input type="checkbox" id="chat-toggle" className="chat-toggle" key={`t${current}`} />
      <label htmlFor="chat-toggle" className="chat-toggle-label">Chats</label>
      <aside className="chat-side" aria-label="Chats">
        <Link href="/earnos/brain?chat=new" className="btn"><Icon name="plus" />New chat</Link>
        <Link href="/earnos/brain?chat=temp" className="extra" aria-current={current === "temp" ? "page" : undefined}><Icon name="ghost" />Temporary chat</Link>
        <h2>Your chats</h2>
        <ul className="chat-list">
          {chats.map((x) => <li key={x.id}><Link href={`/earnos/brain?chat=${x.id}`} aria-current={current === String(x.id) ? "page" : undefined} title={x.title}><Icon name="chat" />{x.title}</Link></li>)}
          {chats.length === 0 && <li className="meta">No chats yet.</li>}
        </ul>
        {routines && <Link href="/earnos/brain?chat=-1" className="extra" aria-current={current === "-1" ? "page" : undefined}><Icon name="clock" />Daily routines</Link>}
        <Link href="/earnos/images" className="extra"><Icon name="image" />Image maker</Link>
        <Link href="/earnos/connectors" className="extra"><Icon name="globe" />Connectors</Link>
      </aside>
    <div className="chat">
      {current === "temp" && <p className="temp-note">Temporary chat: nothing said here is kept in your chat list. Things you ask for, like saving leads or writing a draft, still happen.</p>}
      {!ai && <p className="meta">No AI connected: simple commands only</p>}
      <Composer key={current} chat={current} suggestions={suggestions} count={log.length} start={typeof q === "string" ? q.slice(0, 300) : ""}>
        {log.length === 0 && <div className="welcome"><Mark size={56} /><h2>What should I get done?</h2><p>Talk normally. Slang and Roman Urdu are fine. I find, write, remind and run your website; sending stays with you.</p></div>}
        {log.map((l) => {
          const r = JSON.parse(l.reply) as Reply;
          const records = (r.records ?? []).map((id) => getOpportunity(id, true)?.o).filter((o) => !!o);
          const pictures = libraryItems(db, r.pictures ?? []);
          const draft = r.draft ? getPost(db, r.draft, true) : undefined;
          return (<section key={l.id} className="turn">
            <p className="said">{l.command}</p>
            <div className="answer"><Mark size={30} /><div>
              <p style={{ whiteSpace: "pre-wrap" }}>{r.text.replace(/\*\*/g, "")}</p>
              {r.pick && <label htmlFor="chat-files" className="btn">Choose a photo or video</label>}
              {r.media && <div className="said-media">{r.media.map((m) => /\.(mp4|webm)$/.test(m)
                ? <video key={m} src={m} controls preload="metadata" />
                // eslint-disable-next-line @next/next/no-img-element -- the owner's own upload
                : <img key={m} src={m} alt="Attached" />)}</div>}
              {r.lines && <ul className="clean">{r.lines.map((x, i) => <li key={i} style={{ whiteSpace: "pre-wrap" }}>{x}</li>)}</ul>}
              {records.length > 0 && <div className="tickets">{records.map((o) => <OppCard key={o.id} o={o} href={`/earnos/opportunities/${o.id}`} />)}</div>}
              {pictures.length > 0 && <div className="plates">{pictures.map((p) => (
                <figure className="card shot" key={p.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- remote pictures from many hosts */}
                  <img src={p.image} alt={p.title} loading="lazy" referrerPolicy="no-referrer" />
                  <figcaption className="meta">{p.license}{p.creator ? ` · ${p.creator}` : ""} · <a href={p.page} target="_blank" rel="noopener noreferrer">Source ↗</a></figcaption>
                  <ActionForm action={publishItem.bind(null, p.id, !p.published)}><button className={p.published ? "ghost" : undefined}>{p.published ? "Unpublish" : "Post this"}</button></ActionForm>
                </figure>))}</div>}
              {draft?.draft === 1 && <ActionForm action={publishPost.bind(null, draft.id)}><button>Publish</button></ActionForm>}
              {r.actions && <p className="row">{r.actions.map((x) => <a key={x.href} className="btn do" href={x.href} target={x.href.startsWith("https") ? "_blank" : undefined} rel="noopener noreferrer">{x.label}</a>)}</p>}
              {r.links && <p className="row">{r.links.map((x) => <Link key={x.href + x.label} href={x.href}>{x.label}</Link>)}</p>}
            </div></div>
          </section>);
        })}
      </Composer>
    </div>
    </div>
  );
}
