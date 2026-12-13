import Link from "next/link";
import { plain } from "@/lib/plain";
import { SaveButton } from "./Save";
import type { OppRow } from "@/lib/queries";
import { daysUntil } from "@/lib/pipeline/status";
import { Icon } from "./Icon";

export const fmtPKT = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short"  }).format(new Date(iso)) + " (GMT+5)" : "Not stated";
export const fmtUtcAgo = (iso: string | null) => {
  if (!iso) return "never";
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
};
const STATUS_LABEL: Record<string, [string, string]> = {
  active: ["Listed open", ""], expired: ["Closed", "b-bad"], withdrawn: ["Withdrawn", "b-bad"], awarded: ["Awarded", "b-bad"], amended: ["Amended — recheck", "b-warn"], unverified: ["Unverified", "b-warn"], closed: ["Closed", "b-bad"],
};
export const StatusBadge = ({ s, own }: { s: string; own?: boolean }) => { const [label, c] = STATUS_LABEL[s] ?? [s, ""]; const l = own && s === "active" ? "Open" : label; return <span className={`badge ${c}`}>{l}</span>; };
export const VerifBadge = ({ v }: { v: string }) => <span className={`badge ${v === "detail_verified" ? "b-ok" : ""}`}>{v === "detail_verified" ? "Full notice read" : "Summary only"}</span>;

/** A painted ticket: the stub answers "how long have I got?", the body says what and for whom. */
export function OppCard({ o, href, score }: { o: OppRow; href: string; score?: boolean }) {
  const days = daysUntil(o.closes_at);
  const left = days === null ? null : Math.floor(days);
  const kind = o.type === "freelance" ? "Job" : o.type === "government_tender" ? "Contract" : "Lead";
  const pay = o.estimated_value ? `${o.currency} ${o.estimated_value.toLocaleString("en")}` : /Pay as published: ([^·]+)/.exec(o.procurement_type ?? "")?.[1]?.trim();
  const own = o.source_id !== "ppra-active-tenders";
  const town = o.location?.replace(/[\s.]*-\s*Pakistan$/i, "").replace(/^[a-z]/, (c) => c.toUpperCase());
  const card = (
    <Link href={href} className={`ticket k-${kind.toLowerCase()}${left !== null && left >= 0 && left <= 3 ? " urgent" : ""}`}>
      <span className="stub">
        {days !== null && days <= 0 ? <><b>0</b><small>closed</small></> : left === null ? <><b className="open">Open</b><small>no deadline</small></>
          : left === 0 ? <><b>&lt;1</b><small>day left</small></> : <><b>{left}</b><small>{left === 1 ? "day left" : "days left"}</small></>}
        <em>{kind}</em>
      </span>
      <span className="body">
        <strong>{plain(o.title)}</strong>
        <span className="who">{o.issuer ? plain(o.issuer) : "Organisation not stated"}{town ? ` · ${town}` : ""}</span>
        <span className="chips">
          {o.status !== "active" && <StatusBadge s={o.status} own={own} />}
          {o.source_id === "manual" ? <span className="badge">Added by you</span> : o.source_id === "ppra-active-tenders" ? (o.verification === "detail_verified" ? <VerifBadge v={o.verification} /> : null) : <span className="badge">via {o.source_name}</span>}
          {o.procurement_category && <span className="badge">{o.procurement_category}</span>}
          {score && o.score !== null && <span className="badge">Score {o.score}/100</span>}
        </span>
        <span className="foot">{pay ? <b>{pay}</b> : null}{o.closes_at && <span className="meta">Closes {fmtPKT(o.closes_at)}</span>}</span>
      </span>
    </Link>
  );
  // a button cannot sit inside a link, so the row holds both; the owner's own pages have their own tools
  if (!href.startsWith("/opportunities/")) return card;
  return <div className="saveable">{card}<SaveButton compact tender={{ id: o.id, title: o.title, closes: o.closes_at }} /></div>;
}

export function Filters({ action, q, status, category, module, categories, showModule, types, type }: { action: string; q?: string; status?: string; category?: string; module?: string; categories: string[]; showModule?: boolean; types?: Record<string, string>; type?: string }) {
  return (
    <form className="filters" action={action} role="search">
      <div><label htmlFor="q">Search</label><input id="q" name="q" defaultValue={q} placeholder="Title, organisation, tender no." /></div>
      <div><label htmlFor="status">Status</label><select id="status" name="status" defaultValue={status ?? "active"}><option value="active">Open</option><option value="expired">Closed</option><option value="all">All</option></select></div>
      <div><label htmlFor="category">Category</label><select id="category" name="category" defaultValue={category ?? ""}><option value="">All</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></div>
      {showModule && <div><label htmlFor="module">Area</label><select id="module" name="module" defaultValue={module ?? ""}><option value="">All</option><option value="construction">Construction</option><option value="business">Other business</option></select></div>}
      {types && <div><label htmlFor="type">Type</label><select id="type" name="type" defaultValue={type ?? ""}><option value="">All</option>{Object.entries(types).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>}
      <button type="submit">Apply</button>
    </form>
  );
}

export function Pager({ base, page, pages, params }: { base: string; page: number; pages: number; params: Record<string, string | undefined> }) {
  const link = (p: number) => { const sp = new URLSearchParams(); Object.entries(params).forEach(([k, v]) => v && sp.set(k, v)); sp.set("page", String(p)); return `${base}?${sp}`; };
  if (pages <= 1) return null;
  return <nav className="pager" aria-label="Pagination">{page > 1 && <Link href={link(page - 1)}><Icon name="back" size={16} />Previous</Link>}<span className="meta">Page {page} of {pages}</span>{page < pages && <Link href={link(page + 1)}>Next<Icon name="forward" size={16} /></Link>}</nav>;
}
