"use client";
import { useActionState } from "react";
import Link from "next/link";
import { searchBusinesses, saveFound } from "@/app/earnos/work-actions";
import { ActionForm } from "./ActionForm";

export function FindLeads({ fields, city }: { fields: { id: string; label: string }[]; city: string }) {
  const [s, act, pending] = useActionState(searchBusinesses, null);
  return (<>
    <form action={act} className="card">
      <div className="fields">
        <div><label htmlFor="field">Field</label><select id="field" name="field" key={s?.field} defaultValue={s?.field ?? "dentist"}>{fields.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></div>
        <div><label htmlFor="city">City</label><input id="city" name="city" key={s?.city} defaultValue={s?.city ?? city} /></div>
        <div><label htmlFor="radius">Radius (km)</label><input id="radius" name="radius" type="number" min={3} max={50} defaultValue={20} /></div>
      </div>
      <label className="check"><input type="checkbox" name="noWebsite" /> Only businesses with no website listed</label>
      <button disabled={pending}>{pending ? "Searching… this can take a minute" : "Find businesses"}</button>
      <p aria-live="polite" className={s && !s.ok ? "msg bad" : "msg"}>{s?.message}</p>
    </form>
    {s && s.results.length > 0 && (
      <ActionForm action={saveFound.bind(null, s.field, s.city)} key={`${s.field}-${s.city}-${s.results.length}`}>
        <h2>Tick the ones to call</h2>
        <div className="plates">{s.results.map((b) => (
          <label className="plate" key={b.id}>
            <input type="checkbox" name="pick" value={JSON.stringify(b)} />
            <span className="name">{b.name}</span>
            <span className="number">{b.phone}</span>
            <span className="where">{b.address ?? s.city}</span>
            <span className="chips"><span className={`badge ${b.website ? "" : "b-warn"}`}>{b.website ? "Has website" : "No website listed"}</span><a href={b.url} target="_blank" rel="noopener noreferrer">Map ↗</a></span>
          </label>))}</div>
        <p className="row"><button>Save ticked to call list</button><Link href="/earnos/calls">Open call list</Link></p>
      </ActionForm>)}
  </>);
}
