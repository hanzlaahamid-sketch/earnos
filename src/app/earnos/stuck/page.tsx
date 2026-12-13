import { requireOwner } from "@/lib/auth";
import { reports } from "@/lib/stuck";

export const dynamic = "force-dynamic";
export const metadata = { title: "What did not work" };

export default async function Page() {
  await requireOwner();
  const all = await reports();
  return (<>
    <h1>What did not work</h1>
    <p className="lede">Sentences people sent with “That didn’t work”. Numbers and email addresses are taken out. Build what comes up most.</p>
    {all.length === 0 ? <p>Nothing yet.</p> : <ul>{all.map((x, i) => <li key={i}><strong>{x.said}</strong><br /><span className="meta">{x.on} · Brain said: {x.got}</span></li>)}</ul>}
  </>);
}
