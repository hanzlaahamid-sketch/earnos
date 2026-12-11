import Link from "next/link";
import { MONEY_KINDS, moneyTotals, type MoneyEntry } from "@/lib/money";
import { todayPKT } from "@/lib/today";
import { money, removeMoney } from "@/app/earnos/work-actions";
import { ActionForm } from "./ActionForm";

const n = (v: number) => v.toLocaleString("en-PK");

export function MoneyTotals({ entries }: { entries: MoneyEntry[] }) {
  const totals = moneyTotals(entries);
  if (!totals.length) return <div className="card empty">No money recorded yet.</div>;
  return <div className="grid g3">{totals.map((t) => (
    <div className="card" key={t.currency}>
      <div className="meta">Net cash ({t.currency}): received minus costs</div><h2 style={{ margin: 0 }}>{n(t.net)}</h2>
      <dl className="kv"><dt>Received</dt><dd>{n(t.received)}</dd><dt>Costs</dt><dd>{n(t.cost)}</dd><dt>Invoiced</dt><dd>{n(t.invoiced)}</dd><dt>Agreed</dt><dd>{n(t.agreed)}</dd><dt>Expected</dt><dd>{n(t.expected)}</dd></dl>
    </div>))}</div>;
}

export function MoneyForm({ opportunityId }: { opportunityId: number | null }) {
  return (
    <ActionForm action={money.bind(null, opportunityId)} className="card" reset>
      <div className="fields">
        <div><label htmlFor="m-kind">Kind</label><select id="m-kind" name="kind">{Object.entries(MONEY_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div><label htmlFor="m-amount">Amount</label><input id="m-amount" name="amount" inputMode="decimal" required /></div>
        <div><label htmlFor="m-cur">Currency</label><input id="m-cur" name="currency" defaultValue="PKR" maxLength={3} /></div>
        <div><label htmlFor="m-date">Date</label><input id="m-date" name="onDate" type="date" defaultValue={todayPKT()} required /></div>
        <div><label htmlFor="m-note">Note</label><input id="m-note" name="note" /></div>
      </div>
      <button>Add entry</button>
    </ActionForm>
  );
}

export function MoneyTable({ entries }: { entries: MoneyEntry[] }) {
  if (!entries.length) return null;
  return <div className="card" style={{ overflowX: "auto" }}><table><thead><tr><th>Date</th><th>Kind</th><th>Amount</th><th>For</th><th>Note</th><th /></tr></thead><tbody>
    {entries.map((e) => <tr key={e.id}><td>{e.on_date}</td><td>{MONEY_KINDS[e.kind]}</td><td>{e.currency} {n(e.amount)}</td>
      <td>{e.opportunity_id ? <Link href={`/earnos/opportunities/${e.opportunity_id}`}>{e.title}</Link> : "—"}</td><td>{e.note}</td>
      <td><ActionForm action={removeMoney.bind(null, e.id)}><button className="ghost">Remove</button></ActionForm></td></tr>)}
  </tbody></table></div>;
}
