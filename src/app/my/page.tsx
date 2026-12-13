import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { tradeBySlug } from "@/lib/trades";
import { TradePicker } from "@/components/TradePicker";

export const dynamic = "force-dynamic";
export const metadata = { title: "My desk", robots: { index: false } };

export default async function Page() {
  const trade = tradeBySlug((await cookies()).get("earnos_trade")?.value ?? "");
  if (trade) redirect(`/business/${trade.slug}`);
  return (<>
    <h1>What do you do?</h1>
    <p className="lede">Pick one and you get your own page: a daily book, a tracker, tools, tenders and videos for that work.</p>
    <TradePicker />
  </>);
}
