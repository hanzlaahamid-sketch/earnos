import { cookies } from "next/headers";
import { tradeBySlug } from "@/lib/trades";
import Link from "next/link";
import { TOOLS } from "@/lib/trades";
import { Planner } from "@/components/Planner";
import { Banner } from "@/components/Banner";
import { TOOLS_PICTURE } from "@/lib/slides";
import { Icon } from "@/components/Icon";
import { TOOL_ICONS } from "@/lib/icons";
export const metadata = { title: "Tools" };
const checks = [
  "Is the buyer allowed to accept bids from my type of firm (see eligibility section)?",
  "Does the tender require registration (e.g. professional category, tax registration, sales-tax, chamber/trade licence)? Do I hold it, current?",
  "Experience: does it require similar completed projects, of what value and period? Can I document them?",
  "Financial: turnover, bank statements, solvency certificate or audited accounts required?",
  "Bid security / earnest money: amount, form (e.g. pay order), and who it must be payable to.",
  "Document fee and how documents are obtained (online or in person).",
  "Technical capacity: key staff, machinery, site presence the documents demand.",
  "Is a joint venture or local partner permitted or required?",
  "Submission method, exact closing time, opening time, and bid validity period.",
  "Evaluation basis (lowest evaluated bid, QCBS, etc.) and any disqualification clauses.",
];
export default async function Page() {
  // your own trade's sums come first
  const trade = tradeBySlug((await cookies()).get("earnos_trade")?.value ?? "");
  return (<><Banner {...TOOLS_PICTURE} title="Tools" sub="Sums and checklists for a small business. You give the numbers." />
    {trade && <><h2>For a {trade.name.toLowerCase()}</h2><div className="browse">{trade.tools.map((id) => <Link key={id} href={`/tools/${id}`}><Icon name={TOOL_ICONS[id] ?? "draft"} size={28} /><strong>{TOOLS[id][0]}</strong><span>{TOOLS[id][1]}</span></Link>)}</div></>}
    <h2>Money and stock</h2>
    <div className="browse">{Object.entries(TOOLS).map(([id, [name, text]]) => <Link key={id} href={`/tools/${id}`}><Icon name={TOOL_ICONS[id] ?? "draft"} size={28} /><strong>{name}</strong><span>{text}</span></Link>)}</div>
    <h2>Tender deadline planner</h2><Planner />
    <h2>Tender eligibility checklist</h2>
    <div className="card"><p className="meta">Work through this against the actual tender documents. If any answer is “don’t know”, treat eligibility as unresolved rather than assuming you qualify.</p>
      <ul style={{ listStyle: "none", padding: 0 }}>{checks.map((c, i) => <li key={i} style={{ margin: "8px 0" }}><label style={{ display: "flex", gap: 10, color: "inherit", fontSize: "1rem" }}><input type="checkbox" style={{ minHeight: 0, marginTop: 5 }} /> {c}</label></li>)}</ul></div></>);
}
