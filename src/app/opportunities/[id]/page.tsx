import Link from "next/link";
import { notFound } from "next/navigation";
import { getOpportunity, similarTenders } from "@/lib/queries";
import { getPlace } from "@/lib/place";
import { plain } from "@/lib/plain";
import { StatusBadge, VerifBadge, fmtPKT, OppCard } from "@/components/ui";
import { SaveButton } from "@/components/Save";
import { TenderExtras } from "@/components/TenderExtras";
import { Icon } from "@/components/Icon";
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id); if (!Number.isInteger(id)) notFound();
  const d = getOpportunity(id); if (!d) notFound();
  const { o, changes, evidence } = d; const missing: string[] = JSON.parse(o.missing_json || "[]");
  const similar = similarTenders(o, (await getPlace())?.country);
  return (<>
    <p className="meta"><Link href="/opportunities"><Icon name="back" size={14} /> All opportunities</Link></p>
    <h1>{plain(o.title)}</h1>
    <div className="row"><StatusBadge s={o.status} /><VerifBadge v={o.verification} /><span className="badge">{o.module === "construction" ? "Construction" : "Business"}</span></div>
    {o.status === "expired" && <div className="notice">The closing time has passed. Kept for reference only.</div>}
    <p className="row"><a className="btn" href={o.canonical_url} rel="noopener noreferrer">View original notice at source <Icon name="external" size={16} /></a>
      <SaveButton tender={{ id: o.id, title: o.title, closes: o.closes_at }} />
      <TenderExtras id={o.id} title={o.title} summary={[o.issuer && `Issued by ${o.issuer}`, o.location, o.closes_at ? `Closes ${o.closes_at.slice(0, 10)}` : "No closing date shown"].filter(Boolean).join(". ")} />
      <a href="/alerts">Get alerts like this</a>
      {o.closes_at && o.status === "active" && <a href={`/opportunities/${o.id}/calendar`}>Add closing date to calendar</a>}</p>
    <div className="card"><dl className="kv">
      <dt>Issuing organisation</dt><dd>{o.issuer ? plain(o.issuer) : "Not stated"}{o.office ? ` — ${plain(o.office)}` : ""}</dd>
      <dt>Location</dt><dd>{o.location ?? "Not stated"}</dd>
      <dt>Source tender ID</dt><dd>{o.external_id}{o.reference_no ? ` (ref. ${o.reference_no})` : ""}</dd>
      <dt>Type / category</dt><dd>{[o.procurement_type, o.procurement_category, o.sector, o.nature].filter(Boolean).join(" · ") || "Not stated"}</dd>
      <dt>Procurement method</dt><dd>{o.procurement_method ?? "Not captured"}</dd>
      <dt>Published</dt><dd>{fmtPKT(o.published_at)}</dd>
      <dt>Closes</dt><dd>{fmtPKT(o.closes_at)}<div className="meta">Timezone: {o.closing_timezone}</div></dd>
      <dt>Estimated value</dt><dd>{o.estimated_value ? `${o.currency} ${o.estimated_value.toLocaleString()} (as published)` : "Not published"}</dd>
      <dt>Bid security</dt><dd>{o.bid_security ?? "Not captured"}</dd>
      <dt>Document fee</dt><dd>{o.document_fee ?? "Not captured"}</dd>
      <dt>Source status</dt><dd>{o.source_status ?? "Not stated"}</dd>
      <dt>First seen</dt><dd>{fmtPKT(o.first_seen_at)}</dd>
      <dt>Last checked at source</dt><dd>{fmtPKT(o.last_checked_at)}</dd>
      <dt>Classification</dt><dd>{o.classification_basis}</dd>
    </dl></div>
    <h2>What we don’t know yet</h2>
    <div className="card"><ul className="clean">{missing.map((m) => <li key={m}>{m}</li>)}</ul><p className="meta">Eligibility is not assessed here. Read the tender documents at the source.</p></div>
    {evidence.length > 0 && <><h2>Evidence</h2><div className="card">{evidence.map((e, i) => <p key={i} className="meta">{e.excerpt} — retrieved {fmtPKT(e.fetched_at)}</p>)}</div></>}
    {changes.length > 0 && <><h2>Changes since first seen</h2><div className="card"><table><thead><tr><th>When</th><th>Field</th><th>Was</th><th>Now</th></tr></thead><tbody>{changes.map((c, i) => <tr key={i}><td>{fmtPKT(c.changed_at)}</td><td>{c.field}</td><td>{c.old_value ?? "—"}</td><td>{c.new_value ?? "—"}</td></tr>)}</tbody></table></div></>}
    {similar.length > 0 && <><h2>Similar tenders still open</h2><div className="tickets">{similar.map((s) => <OppCard key={s.id} o={s} href={`/opportunities/${s.id}`} />)}</div></>}
  </>);
}
