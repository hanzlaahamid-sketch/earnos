import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listContacts, CONTACT_KINDS, CONTACT_STATUS } from "@/lib/contacts";
import { ActionForm } from "@/components/ActionForm";
import { ContactFields } from "@/components/ContactFields";
import { Icon } from "@/components/Icon";
import { contact } from "../work-actions";
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; link?: string }> }) {
  await requireOwner();
  const sp = await searchParams; const q = typeof sp.q === "string" ? sp.q : ""; const link = Number(sp.link) || undefined;
  const people = listContacts(getDb(), q);
  return (<><h1>Contacts</h1><p className="lede">Private to you. Open a contact to write a message; you send it from your own phone or email.</p>
    <details className="card" open={!!link || people.length === 0}><summary><Icon name="plus" /> Add a contact</summary>
      <ActionForm action={contact.bind(null, null)} reset><ContactFields opportunityId={link} /><p><button>Save contact</button></p></ActionForm></details>
    <form className="filters" action="/earnos/contacts" role="search" style={{ marginTop: 18 }}><div><label htmlFor="q">Search</label><input id="q" name="q" defaultValue={q} /></div><button>Search</button></form>
    {people.length === 0 ? <div className="card empty">No contacts{q ? " match." : " yet."}</div> : <div className="grid g3">{people.map((p) => (
      <Link key={p.id} className="card opp person" href={`/earnos/contacts/${p.id}`}>
        <span className="avatar" aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>
        <div><div className="t">{p.name}</div><div className="meta">{[CONTACT_KINDS[p.kind], p.role, p.location].filter(Boolean).join(" · ")}</div>
          <div className="row"><span className="badge">{CONTACT_STATUS[p.status]}</span>{p.permission === "do_not_contact" && <span className="badge b-bad">Do not contact</span>}{p.follow_up_on && <span className="meta">Follow up {p.follow_up_on}</span>}</div></div>
      </Link>))}</div>}</>);
}
