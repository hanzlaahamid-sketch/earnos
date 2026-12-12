import { dialable } from "@/lib/phone";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getContact, listMessages, openLink, unfilled, CHANNELS, PURPOSES } from "@/lib/contacts";
import { ActionForm } from "@/components/ActionForm";
import { ContactFields } from "@/components/ContactFields";
import { Icon, type IconName } from "@/components/Icon";
import { fmtPKT } from "@/components/ui";
import { contact, newMessage, messageStep, reply } from "../../work-actions";
export const dynamic = "force-dynamic";

const CHANNEL_ICON: Record<string, IconName> = { whatsapp: "chat", email: "mail", sms: "chat", call: "phone", other: "chat" };
const options = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => <option key={k} value={k}>{v}</option>);

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const id = Number((await params).id); const db = getDb();
  const c = Number.isInteger(id) ? getContact(db, id) : undefined;
  if (!c) notFound();
  const messages = listMessages(db, id); const blocked = c.permission === "do_not_contact";
  return (<><p className="meta"><Link href="/earnos/contacts"><Icon name="back" size={14} /> Contacts</Link></p><h1>{c.name}</h1>
    <div className="row">{c.phone && <span className="badge"><Icon name="phone" size={14} /> {dialable(c.phone)}</span>}{c.email && <span className="badge"><Icon name="mail" size={14} /> {c.email}</span>}
      {c.opportunity_id && <Link href={`/earnos/opportunities/${c.opportunity_id}`}>Linked record #{c.opportunity_id}</Link>}{c.source_url && <a href={c.source_url} target="_blank" rel="noopener noreferrer">Source ↗</a>}</div>
    {blocked && <div className="notice"><strong>Do not contact.</strong> Drafting and sending are switched off for this person.</div>}
    {c.permission === "unknown" && <div className="notice">You have not recorded permission to contact this person. A publicly listed business contact or a yes from them is a good basis; record it below.</div>}

    {!blocked && <><h2>Write a message</h2>
      <ActionForm action={newMessage.bind(null, id)} className="card"><div className="row">
        <div><label htmlFor="purpose">Purpose</label><select id="purpose" name="purpose">{options(PURPOSES)}</select></div>
        <div><label htmlFor="channel">Channel</label><select id="channel" name="channel" defaultValue={c.phone ? "whatsapp" : "email"}>{options(CHANNELS)}</select></div>
        <button>Start draft</button></div></ActionForm></>}

    <h2>Conversation</h2>
    {messages.length === 0 && <div className="card empty">No messages yet.</div>}
    <div className="thread">{messages.map((m) => {
      if (m.status !== "draft") return (
        <div key={m.id} className={`bubble ${m.direction}`}><div className="meta"><Icon name={CHANNEL_ICON[m.channel]} size={14} /> {m.direction === "in" ? "They said" : "You sent"} · {CHANNELS[m.channel]} · {fmtPKT(m.at)}</div>
          {m.subject && <strong>{m.subject}</strong>}<div className="text">{m.body}</div></div>);
      const link = openLink(c, m); const gap = unfilled(m);
      return (
        <div key={m.id} className="card">
          <div className="row"><Icon name={CHANNEL_ICON[m.channel]} /><strong>Draft · {CHANNELS[m.channel]}</strong></div>
          <ActionForm action={messageStep.bind(null, m.id)}>
            <label htmlFor={`s${m.id}`}>Subject</label><input id={`s${m.id}`} name="subject" className="wide" defaultValue={m.subject} />
            <label htmlFor={`b${m.id}`}>Message</label><textarea id={`b${m.id}`} name="body" className="wide" rows={9} defaultValue={m.body} />
            <div className="row"><button name="step" value="save" className="ghost">Save</button><button name="step" value="sent" disabled={blocked}>I sent it</button></div>
          </ActionForm>
          {link ? <p><a className="btn ghost" href={link} target="_blank" rel="noopener noreferrer">Open in {CHANNELS[m.channel]} <Icon name="external" size={14} /></a> <span className="meta">Opens the saved text. You press send there.</span></p>
            : <p className="meta">{gap ? `Fill in ${gap} and save to get the open button.` : "Add a matching phone number or email to open this directly, or copy the text."}</p>}
        </div>);
    })}</div>

    <h2>Record their reply</h2>
    <ActionForm action={reply.bind(null, id)} className="card" reset>
      <div className="row"><div><label htmlFor="r-channel">Channel</label><select id="r-channel" name="channel" defaultValue={c.phone ? "whatsapp" : "email"}>{options(CHANNELS)}</select></div></div>
      <label htmlFor="r-body">What they said</label><textarea id="r-body" name="body" className="wide" rows={3} />
      <label className="check"><input type="checkbox" name="optOut" /> They asked me to stop contacting them</label>
      <button>Save reply</button>
    </ActionForm>

    <h2>Details</h2>
    <ActionForm action={contact.bind(null, id)} className="card" key={`${c.status}-${c.permission}-${c.follow_up_on}`}><ContactFields c={c} /><p><button>Save changes</button></p></ActionForm></>);
}
