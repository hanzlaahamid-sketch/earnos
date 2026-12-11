import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listMoney } from "@/lib/money";
import { MoneyForm, MoneyTable, MoneyTotals } from "@/components/Money";
export const dynamic = "force-dynamic";

export default async function Page() {
  await requireOwner();
  const entries = listMoney(getDb());
  return (<><h1>Money</h1><p className="lede">Only “Received” is cash. To record money for a particular lead, add it from that lead’s page.</p>
    <MoneyTotals entries={entries} /><h2>Add an entry</h2><MoneyForm opportunityId={null} /><h2>Entries</h2><MoneyTable entries={entries} /></>);
}
