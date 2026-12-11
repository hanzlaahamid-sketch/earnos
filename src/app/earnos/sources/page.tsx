import { requireOwner } from "@/lib/auth";
import { sourceRuns, sourceRow } from "@/lib/queries";
import { RefreshForm } from "@/components/RefreshForm";
import { FeedForm } from "@/components/FeedForm";
import { ActionForm } from "@/components/ActionForm";
import { countryTenders } from "../work-actions";
import { getPlace } from "@/lib/place";
import { PPRA_SOURCE } from "@/lib/sources/ppra";
import { FEEDS } from "@/lib/sources/feeds";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { fmtPKT } from "@/components/ui";
import Link from "next/link";
import { togglePause } from "../actions";
export const dynamic = "force-dynamic";

export default async function Page() {
  await requireOwner();
  const place = await getPlace(); const runs = sourceRuns(); const src = sourceRow(); const s = getSettings(getDb());
  const name = (id: string) => (id === PPRA_SOURCE.id ? "PPRA" : FEEDS.find((f) => f.id === id)?.name ?? id.replace("worldbank-", "World Bank "));
  return (<><h1>Sources</h1>
    <p className="lede">{s.autoRefresh ? `Checked automatically every ${s.intervalHours} hours while the app is running.` : "Automatic checking is off."} <Link href="/earnos/settings">Change in Settings</Link></p>
    <div className="grid g3">
      <div className="card"><h3>{PPRA_SOURCE.name}</h3><p className="meta">Government tenders. {PPRA_SOURCE.method}</p>
        <RefreshForm />{src && <form action={togglePause}><button className="ghost">{src.paused ? "Resume PPRA" : "Pause PPRA"}</button></form>}</div>
      {FEEDS.map((f) => <div className="card" key={f.id}><h3><a href={f.site} target="_blank" rel="noopener noreferrer">{f.name}</a></h3><p className="meta">Remote jobs, private to you. {f.terms}</p><span className="badge">{s[f.id] ? "On" : "Off"}</span></div>)}
    </div>
    <h2>World Bank tenders</h2>
    <div className="card"><p className="meta">Open procurement notices for World Bank financed projects{place ? ` in ${place.name}` : ""}. Free public data, credited to the World Bank.</p><ActionForm action={countryTenders}><button>{place ? `Get tenders for ${place.name}` : "Set a country in Settings first"}</button></ActionForm></div>
    <p /><FeedForm />
    <h2>Run history</h2>
    {runs.length === 0 ? <div className="card empty">No runs yet.</div> : <div className="card" style={{ overflowX: "auto" }}><table><thead><tr><th>Started</th><th>Source</th><th>Trigger</th><th>Status</th><th>Fetched</th><th>New</th><th>Updated</th><th>Error</th></tr></thead><tbody>
      {runs.map((r) => <tr key={r.id}><td>{fmtPKT(r.started_at)}</td><td>{name(r.source_id)}</td><td>{r.trigger}</td><td>{r.status}</td><td>{r.fetched}</td><td>{r.inserted}</td><td>{r.updated}</td><td>{r.error}</td></tr>)}</tbody></table></div>}</>);
}
