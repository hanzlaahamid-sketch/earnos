import { listOpportunities, categories, type Filters as F } from "@/lib/queries";
import { OppCard, Filters, Pager } from "./ui";
import { OPP_TYPES } from "@/lib/leads";
import { ActionForm } from "./ActionForm";
import { SaveSearch } from "./SaveSearch";
import Link from "next/link";
import { addSearch } from "@/app/earnos/work-actions";

export function OppList({ base, filters, fixedModule, scoreView = false, itemBase }: { base: string; filters: F; fixedModule?: string; scoreView?: boolean; itemBase: string }) {
  const f = { ...filters, module: fixedModule ?? filters.module };
  const { rows, total, page, pages } = listOpportunities(f, scoreView, scoreView);
  return (
    <>
      <Filters action={base} q={f.q} status={f.status} category={f.category} module={f.module} categories={categories()} showModule={!fixedModule} types={scoreView ? OPP_TYPES : undefined} type={f.type} />
      <p className="meta" aria-live="polite">{total} {total === 1 ? "record" : "records"} match.</p>
      {scoreView && (f.q || f.type) && <ActionForm action={addSearch.bind(null, f.q ?? "", f.type ?? "")} reset><div className="row"><input name="name" aria-label="Name for this search" placeholder="Name (optional)" /><button className="ghost">Save this search</button></div></ActionForm>}
      {!scoreView && (f.q || f.category) && <SaveSearch q={f.q ?? ""} category={f.category ?? ""} />}
      {rows.length === 0 ? <div className="card empty"><p>No records match these filters.</p><p className="row" style={{ justifyContent: "center" }}><Link className="btn" href={base}>Show all open tenders</Link><Link className="btn ghost" href={`${base}?status=all${f.q ? `&q=${encodeURIComponent(f.q)}` : ""}`}>Include closed ones</Link></p></div>
        : <div className="tickets">{rows.map((o) => <OppCard key={o.id} o={o} href={`${itemBase}/${o.id}`} score={scoreView} />)}</div>}
      <Pager base={base} page={page} pages={pages} params={{ q: f.q, status: f.status, category: f.category, module: fixedModule ? undefined : f.module, type: f.type }} />
    </>
  );
}
export const parseFilters = (sp: Record<string, string | string[] | undefined>): F => {
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const page = Number(s("page")); return { q: s("q"), status: s("status"), category: s("category"), module: s("module"), type: s("type"), page: Number.isFinite(page) && page > 0 ? page : 1 };
};
