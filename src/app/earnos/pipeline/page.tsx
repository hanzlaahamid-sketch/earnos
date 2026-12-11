import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { workQueue } from "@/lib/today";
import { STAGES, STAGE_LABEL } from "@/lib/workflow";
import { fmtPKT } from "@/components/ui";
export const dynamic = "force-dynamic";

export default async function Page() {
  await requireOwner();
  const items = workQueue(getDb()).pipeline;
  return (<><h1>Pipeline</h1>
    {items.length === 0 && <div className="card empty">Nothing tracked yet. Open a record in the <Link href="/earnos/opportunities">Explorer</Link> and set its stage.</div>}
    {STAGES.map((s) => { const group = items.filter((i) => i.stage === s); return group.length ? <section key={s}><h2>{STAGE_LABEL[s]} ({group.length})</h2><div className="grid">
      {group.map((i) => <Link key={i.id} className="card opp" href={`/earnos/opportunities/${i.id}`}><div className="t">{i.title}</div><div className="meta">{i.next_action ?? "No next action set"}{i.closes_at ? ` · closes ${fmtPKT(i.closes_at)}` : ""}{i.follow_up_on ? ` · follow up ${i.follow_up_on}` : ""}</div></Link>)}
    </div></section> : null; })}</>);
}
