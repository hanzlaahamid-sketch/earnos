import Link from "next/link";
import { getOpportunity } from "@/lib/queries";
import { fmtPKT } from "@/components/ui";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata = { title: "Compare tenders", robots: { index: false } };

const ROWS = [["issuer", "Issued by"], ["location", "Where"], ["procurement_category", "Kind"], ["closes_at", "Closes"], ["estimated_value", "Value"], ["bid_security", "Bid security"], ["document_fee", "Document fee"], ["last_checked_at", "Last checked"]] as const;

export default async function Page({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const ids = [...new Set(String((await searchParams).ids ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 4);
  const list = ids.flatMap((id) => getOpportunity(id)?.o ?? []);
  if (list.length < 2) return (<><h1>Compare tenders</h1><div className="card empty">Save at least two tenders, then press Compare. <Link href="/saved">Open saved</Link></div></>);
  const show = (key: (typeof ROWS)[number][0], v: unknown) => (v === null || v === undefined || v === "" ? "Not published" : key === "closes_at" || key === "last_checked_at" ? fmtPKT(String(v)) : String(v));
  return (<>
    <h1>Compare tenders</h1>
    <p className="lede">Only what each notice publishes. Read the originals before deciding.</p>
    <div className="card" style={{ overflowX: "auto" }}>
      <table className="tool-table">
        <thead><tr><th><span className="sr">Detail</span></th>{list.map((o) => <th key={o.id}><Link href={`/opportunities/${o.id}`}>{o.title}</Link></th>)}</tr></thead>
        <tbody>
          {ROWS.map(([key, label]) => <tr key={key}><th scope="row">{label}</th>{list.map((o) => <td key={o.id}>{show(key, o[key])}</td>)}</tr>)}
          <tr><th scope="row">Official notice</th>{list.map((o) => <td key={o.id}><a href={o.canonical_url} target="_blank" rel="noopener noreferrer">Open <Icon name="external" size={14} /></a></td>)}</tr>
        </tbody>
      </table>
    </div>
  </>);
}
