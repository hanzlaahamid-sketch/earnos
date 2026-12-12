import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getOpportunity } from "@/lib/queries";
import { suggestLane } from "@/lib/pipeline/scoring";
import { OPP_TYPES } from "@/lib/leads";
import { listMoney } from "@/lib/money";
import { listContacts } from "@/lib/contacts";
import { Icon } from "@/components/Icon";
import { STAGES, STAGE_LABEL, DRAFT_KINDS, listDrafts, stageOf } from "@/lib/workflow";
import type { ScoreResult, NormalizedOpportunity } from "@/lib/types";
import { StatusBadge, fmtPKT } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { MoneyForm, MoneyTable, MoneyTotals } from "@/components/Money";
import { tracking, verified, newDraft, draftStep } from "../../work-actions";
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const id = Number((await params).id); if (!Number.isInteger(id)) notFound();
  const found = getOpportunity(id, true); if (!found) notFound();
  const { o } = found;
  const db = getDb(); const track = stageOf(db, id); const drafts = listDrafts(db, id); const entries = listMoney(db, id);
  const own = o.source_id !== "ppra-active-tenders";
  const sc: ScoreResult | null = o.score_json ? JSON.parse(o.score_json) : null;
  const missing: string[] = sc?.missing ?? JSON.parse(o.missing_json || "[]");
  const lane = suggestLane({ verification: o.verification } as NormalizedOpportunity);
  return (<><p className="meta"><Link href="/earnos/opportunities"><Icon name="back" size={14} /> Explorer</Link></p><h1>{o.title}</h1>
    <div className="row"><span className="badge">{OPP_TYPES[o.type]}</span><StatusBadge s={o.status} own={own} />{sc && <span className="badge">Score {sc.total}/100</span>}
      {o.canonical_url && <a href={o.canonical_url} target="_blank" rel="noopener noreferrer">{o.source_name ? `View on ${o.source_name}` : "Original source"} ↗</a>}{!own && <Link href={`/opportunities/${o.id}`}>Public view</Link>}</div>
    <div className="card" style={{ marginTop: 14 }}><dl className="kv">
      <dt>Organisation</dt><dd>{o.issuer ?? "Not stated"}</dd><dt>Location</dt><dd>{o.location ?? "Not stated"}</dd>
      <dt>Deadline</dt><dd>{fmtPKT(o.closes_at)}</dd>
      <dt>Value</dt><dd>{o.estimated_value ? `${o.currency} ${o.estimated_value.toLocaleString()}` : "Not stated"}</dd>
      <dt>Contact</dt><dd>{[o.contact_name, o.contact_email].filter(Boolean).join(" · ") || "Not captured"}</dd>
      {o.source_name && <><dt>Found via</dt><dd>{o.source_name}</dd></>}
      {o.procurement_type && o.source_id !== "ppra-active-tenders" && <><dt>Details</dt><dd>{o.procurement_type}</dd></>}
      <dt>You checked the source</dt><dd>{o.verified_at ? fmtPKT(o.verified_at) : "Not yet"}</dd></dl>
      <ActionForm action={verified.bind(null, id)}><button className="ghost">I checked this against the source</button></ActionForm></div>

    <h2>Track</h2>
    <ActionForm action={tracking.bind(null, id)} className="card">
      <div className="fields">
        <div><label htmlFor="stage">Stage</label><select key={track?.stage} id="stage" name="stage" defaultValue={track?.stage ?? "discovered"}>{STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}</select></div>
        <div><label htmlFor="nextAction">Next action</label><input id="nextAction" name="nextAction" defaultValue={o.next_action ?? ""} /></div>
        <div><label htmlFor="followUpOn">Follow up on</label><input id="followUpOn" name="followUpOn" type="date" defaultValue={track?.follow_up_on ?? ""} /></div>
      </div>
      <label htmlFor="notes">Notes</label><textarea id="notes" name="notes" className="wide" rows={3} defaultValue={o.notes ?? ""} />
      <p><button>Save</button></p>
    </ActionForm>

    <h2>Drafts</h2><p className="meta">Nothing is sent by this app. Approve the exact text, copy it into your own email or chat, send it, then record that here. Editing after approval cancels the approval.</p>
    <ActionForm action={newDraft.bind(null, id)} className="card">
      <div className="row"><div><label htmlFor="kind">New draft</label><select id="kind" name="kind">{Object.entries(DRAFT_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div><button>Create from template</button></div>
    </ActionForm>
    {drafts.map((d) => { const sent = d.status === "sent"; return (
      <ActionForm key={d.id} action={draftStep.bind(null, d.id)} className="card">
        <div className="row"><strong>{DRAFT_KINDS[d.kind]}</strong><span className={`badge ${d.status === "approved" || sent ? "b-ok" : d.status === "rejected" ? "b-bad" : "b-warn"}`}>{d.status}</span><span className="meta">updated {fmtPKT(d.updated_at)}</span></div>
        <label htmlFor={`r${d.id}`}>To (email, phone or portal)</label><input id={`r${d.id}`} name="recipient" className="wide" defaultValue={d.recipient} readOnly={sent} />
        <label htmlFor={`s${d.id}`}>Subject</label><input id={`s${d.id}`} name="subject" className="wide" defaultValue={d.subject} readOnly={sent} />
        <label htmlFor={`b${d.id}`}>Message</label><textarea id={`b${d.id}`} name="body" className="wide" rows={12} defaultValue={d.body} readOnly={sent} />
        {!sent && <div className="row"><button name="step" value="save" className="ghost">Save</button><button name="step" value="approve">Approve this text</button><button name="step" value="reject" className="ghost">Reject</button>{d.status === "approved" && <button name="step" value="sent">I sent it</button>}</div>}
      </ActionForm>); })}

    <h2><Icon name="people" size={20} /> People</h2><div className="card row">{listContacts(db, "", id).map((p) => <Link key={p.id} className="badge" href={`/earnos/contacts/${p.id}`}>{p.name}</Link>)}<Link href={`/earnos/contacts?link=${id}`}>Add a contact for this record</Link></div>

    <h2>Money for this record</h2>{entries.length > 0 && <MoneyTotals entries={entries} />}<MoneyForm opportunityId={id} /><MoneyTable entries={entries} />

    {!own && sc && <>
      {sc.disqualified.length > 0 && <div className="notice" style={{ borderColor: "var(--bad)", background: "#fef2f2" }}><strong>Hard disqualifiers (separate from score):</strong> {sc.disqualified.join("; ")}</div>}
      <div className="notice"><strong>Engagement lane: {lane.lane.replace("_", " ")}.</strong> {lane.reason}</div>
      <h2>Score breakdown</h2><div className="grid">{sc.breakdown.map((b) => <div className="card" key={b.key}><div className="row" style={{ justifyContent: "space-between" }}><h3>{b.label}</h3><strong>{b.points}/{b.max}</strong></div><div className="bar"><i style={{ width: `${(b.points / b.max) * 100}%` }} /></div><ul className="clean meta">{b.notes.map((n) => <li key={n}>{n}</li>)}</ul></div>)}</div></>}
    <h2>Missing information</h2><div className="card"><ul className="clean">{missing.map((m) => <li key={m}>{m}</li>)}</ul></div></>);
}
