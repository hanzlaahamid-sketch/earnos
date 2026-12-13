import Link from "next/link";
import { cookies } from "next/headers";
import { tradeBySlug } from "@/lib/trades";
import { matchingTenders, browseCounts } from "@/lib/queries";
import { rank, inCity } from "@/lib/fit";
import { OppCard } from "./ui";
import { ForYouForm, ForgetChoice } from "./ForYouForm";

/** The home page's answer to "what is here for me". Asked once; the choice stays in the visitor's browser. */
export async function ForYou({ country }: { country?: string }) {
  const jar = await cookies();
  const trade = tradeBySlug(jar.get("earnos_trade")?.value ?? "");
  if (!trade) return <ForYouForm cities={browseCounts(country).cities.map((c) => c.name)} />;
  const city = decodeURIComponent(jar.get("earnos_city")?.value ?? "");
  const all = rank(matchingTenders(country, trade.words, trade.categories, 200).rows, trade, city);
  const near = inCity(all.map((x) => x.o), city);
  const rows = (near.length ? near : all.map((x) => x.o)).slice(0, 4);
  return (<>
    <div className="section-head"><h2>For you: {trade.name}{city && near.length ? ` in ${city}` : ""}</h2><span className="row"><Link href="/my">Open my desk</Link><ForgetChoice /></span></div>
    <div className="tickets">
      {city && !near.length && <p className="meta none">Nothing open in {city} for this work today. Here is what is open elsewhere.</p>}
      {rows.length ? rows.map((o) => <OppCard key={o.id} o={o} href={`/opportunities/${o.id}`} />) : <p className="meta none">No open tender matches your work today. <Link href="/opportunities">See all of them</Link></p>}
    </div>
  </>);
}
