import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { listSearches } from "@/lib/saved";
import { OPP_TYPES } from "@/lib/leads";
import { ActionForm } from "@/components/ActionForm";
import { settings, removeSearch } from "../work-actions";
export const dynamic = "force-dynamic";

export default async function Page() {
  await requireOwner();
  const db = getDb(); const s = getSettings(db); const searches = listSearches(db);
  const check = (name: string, label: string, on: boolean) => <label className="check"><input type="checkbox" name={name} defaultChecked={on} /> {label}</label>;
  return (<><h1>Settings</h1>
    <ActionForm action={settings}>
      <h2>You</h2>
      <div className="card"><div className="fields">
        <div><label htmlFor="myName">Your name (used in call scripts)</label><input id="myName" name="myName" defaultValue={s.myName} /></div>
        <div><label htmlFor="offer">What you offer</label><input id="offer" name="offer" defaultValue={s.offer} placeholder="websites, repairs, design…" /></div>
        <div><label htmlFor="country">Country code (empty = detect automatically)</label><input id="country" name="country" maxLength={2} defaultValue={s.country} placeholder={s.detected || "PK"} /></div>
      </div></div>
      <h2>Automatic checking</h2>
      <div className="card">
        {check("autoRefresh", "Check sources automatically while the app is running", s.autoRefresh)}
        {check("remotive", "Remotive remote jobs", s.remotive)}
        {check("jobicy", "Jobicy remote jobs", s.jobicy)}
        <div className="fields">
          <div><label htmlFor="intervalHours">Hours between checks (6 or more)</label><input id="intervalHours" name="intervalHours" type="number" min={6} max={168} defaultValue={s.intervalHours} /></div>
          <div><label htmlFor="ppraPages">PPRA pages per check (50 tenders each)</label><input id="ppraPages" name="ppraPages" type="number" min={1} max={10} defaultValue={s.ppraPages} /></div>
        </div>
        <label htmlFor="keywords">Keep only remote jobs mentioning any of these (comma separated, empty keeps all)</label>
        <input id="keywords" name="keywords" className="wide" defaultValue={s.keywords} placeholder="design, writing, developer" />
      </div>
      <h2>About you (used to rank tenders)</h2>
      <div className="card"><div className="fields">
        <div><label htmlFor="categories">Tender categories you pursue</label><input id="categories" name="categories" defaultValue={s.profile.preferredCategories.join(", ")} /></div>
        <div><label htmlFor="minValue">Smallest worthwhile job (PKR)</label><input id="minValue" name="minValue" type="number" min={0} defaultValue={s.profile.minValuePkr} /></div>
        <div><label htmlFor="goodValue">Target job size (PKR)</label><input id="goodValue" name="goodValue" type="number" min={1} defaultValue={s.profile.goodValuePkr} /></div>
        <div><label htmlFor="pec">Registered with PEC?</label><select id="pec" name="pec" defaultValue={s.profile.registeredWithPEC === null ? "" : s.profile.registeredWithPEC ? "yes" : "no"}><option value="">Not set</option><option value="yes">Yes</option><option value="no">No</option></select></div>
      </div></div>
      <p><button>Save settings</button></p>
    </ActionForm>
    <h2>Your data</h2>
    <p className="meta">A copy of the online data is also kept for each of the last seven days.</p>
    <p><a className="btn" href="/earnos/backup" download>Download a backup</a></p>
    <h2>Saved searches</h2>
    {searches.length === 0 ? <div className="card empty">None yet. Search in the Explorer, then press “Save this search”.</div> : <div className="grid">{searches.map((x) => (
      <div className="card row between" key={x.id}><div><strong>{x.name}</strong><div className="meta">{[x.q && `“${x.q}”`, x.type && OPP_TYPES[x.type as keyof typeof OPP_TYPES]].filter(Boolean).join(" · ")}</div></div>
        <ActionForm action={removeSearch.bind(null, x.id)}><button className="ghost">Remove</button></ActionForm></div>))}</div>}</>);
}
