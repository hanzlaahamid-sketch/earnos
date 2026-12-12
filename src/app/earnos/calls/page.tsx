import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { callList, callScript, CALL_OUTCOMES } from "@/lib/contacts";
import { getSettings } from "@/lib/settings";
import { todayPKT } from "@/lib/today";
import { FIELDS, type FieldId } from "@/lib/sources/osm";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/Icon";
import { dialable } from "@/lib/phone";
import { callResult } from "../work-actions";
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ field?: string }> }) {
  await requireOwner();
  const raw = (await searchParams).field;
  const field = raw && Object.hasOwn(FIELDS, raw) ? raw : "";
  const db = getDb(); const s = getSettings(db); const list = callList(db, todayPKT(), field);
  const [first, ...rest] = list;
  return (<><h1>Calls</h1>
    <form className="filters" action="/earnos/calls"><div><label htmlFor="field">Field</label><select id="field" name="field" defaultValue={field}><option value="">All fields</option>{Object.entries(FIELDS).map(([id, f]) => <option key={id} value={id}>{f.label}</option>)}</select></div><button>Show</button></form>
    {!first ? <div className="card empty">Nobody left to call. <Link href="/earnos/find">Find leads</Link> or add a contact with a phone number.</div> : <>
      <div className="card">
        <p className="meta">Next call · {list.length} on the list{first.field ? ` · ${FIELDS[first.field as FieldId]?.label ?? first.field}` : ""}</p>
        <h2 style={{ margin: "4px 0" }}><Link href={`/earnos/contacts/${first.id}`}>{first.name}</Link></h2>
        <p><a className="btn" href={`tel:${dialable(String(first.phone))}`}><Icon name="phone" /> Call {dialable(String(first.phone))}</a></p>
        {first.notes && <p className="meta">{first.notes}</p>}
        <h3>What to say</h3><ol>{callScript(first.name, s.myName, s.offer).map((line) => <li key={line}>{line}</li>)}</ol>
        <ActionForm action={callResult.bind(null, first.id)} key={first.id}><h3>How did it go?</h3><div className="row">{Object.entries(CALL_OUTCOMES).map(([k, v]) => <button key={k} name="outcome" value={k} className={k === "interested" ? undefined : "ghost"}>{v}</button>)}</div></ActionForm>
      </div>
      {rest.length > 0 && <><h2>Up next</h2><div className="plates">{rest.map((c) => <Link key={c.id} className="plate" href={`/earnos/contacts/${c.id}`}><span className="name">{c.name}</span><span className="number">{dialable(String(c.phone ?? ""))}</span><span className="where">{c.location ?? ""}</span></Link>)}</div></>}
    </>}</>);
}
