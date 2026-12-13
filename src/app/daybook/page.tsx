import { cookies } from "next/headers";
import { DayBook, type Words } from "@/components/DayBook";

export const dynamic = "force-dynamic";
export const metadata = { title: "Day book: sales, udhaar and expenses", description: "A free daily book for shops and small businesses: sales, expenses, udhaar with WhatsApp reminders, and what to reorder." };

const SHOP: Words = { sale: "Sale", expense: "Expense", gave: "Udhaar given", got: "Udhaar received", person: "Customer" };
const CLIENT: Words = { sale: "Payment", expense: "Expense", gave: "Client owes", got: "Client paid", person: "Client" };
const WORDS: Record<string, Words> = { shopkeeper: SHOP, trader: SHOP, restaurant: SHOP, manufacturer: SHOP, agriculture: SHOP };

export default async function Page() {
  const trade = (await cookies()).get("earnos_trade")?.value ?? "";
  return (<>
    <h1>Day book</h1>
    <p className="lede">Type an amount, press what it was. Your cash, udhaar and stock stay up to date.</p>
    <DayBook words={trade ? (WORDS[trade] ?? CLIENT) : SHOP} />
  </>);
}
