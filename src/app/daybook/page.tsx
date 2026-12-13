import { cookies } from "next/headers";
import { DayBook } from "@/components/DayBook";
import { DESKS } from "@/lib/desks";

export const dynamic = "force-dynamic";
export const metadata = { title: "Day book: sales, credit and expenses", description: "A free daily book for shops and small businesses: sales, expenses, credit with WhatsApp reminders, and what to reorder." };

export default async function Page() {
  const trade = (await cookies()).get("earnos_trade")?.value ?? "";
  return (<>
    <h1>Day book</h1>
    <p className="lede">Type an amount, press what it was. Your cash, credit and stock stay up to date.</p>
    <DayBook words={(DESKS[trade] ?? DESKS.shopkeeper).words} goods={(DESKS[trade] ?? DESKS.shopkeeper).goods} />
  </>);
}
