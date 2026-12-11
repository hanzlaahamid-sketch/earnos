import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { CONNECTORS, connected, type ConnectorId } from "@/lib/connectors";
import { ActionForm } from "@/components/ActionForm";
import { connect, disconnect } from "../work-actions";
export const dynamic = "force-dynamic";

export default async function Page() {
  await requireOwner();
  const on = new Set<string>(connected(getDb()));
  return (<><h1>Connectors</h1>
    <p className="lede">Send your posts to other places. Nothing is sent until you press a button on a post, or tell the brain “share post 1 to telegram”.</p>
    <div className="grid g3">{(Object.keys(CONNECTORS) as ConnectorId[]).map((id) => { const c = CONNECTORS[id]; return (
      <section className="card" key={id}>
        <h3>{c.label} {on.has(id) && <span className="badge b-ok">Connected</span>}</h3>
        <p className="meta">{c.help}</p>
        <ActionForm action={connect.bind(null, id)} reset>
          {c.fields.map(([name, label, type]) => <div key={name}><label htmlFor={`${id}-${name}`}>{label}</label><input id={`${id}-${name}`} name={name} type={type} className="wide" autoComplete="off" placeholder={on.has(id) ? "saved (type to replace)" : ""} /></div>)}
          <p><button>{on.has(id) ? "Replace" : "Connect"}</button></p>
        </ActionForm>
        {on.has(id) && <ActionForm action={disconnect.bind(null, id)}><button className="ghost">Disconnect</button></ActionForm>}
      </section>); })}</div>
    <h2>No setup needed</h2>
    <div className="card"><p style={{ margin: 0 }}>Every post and article has <strong>WhatsApp, X and LinkedIn</strong> share buttons. They open that app with your text filled in, and you press send there. <Link href="/library">Go to Posts</Link></p></div>
    <p className="meta">Keys are stored encrypted on this computer and are never shown again or sent to the AI.</p></>);
}
