import Link from "next/link";
import { notFound } from "next/navigation";
import { fieldBySlug } from "@/lib/fields";
import { tradeBySlug, TOOLS } from "@/lib/trades";
import { CopyText } from "@/components/CopyText";
import { Figure } from "@/components/Figure";

export const metadata = { title: "Tools for this field" };

export default async function Page({ params }: { params: Promise<{ field: string }> }) {
  const field = fieldBySlug((await params).field);
  if (!field) notFound();
  const tools = [...new Set(field.trades.flatMap((slug) => tradeBySlug(slug)!.tools))];
  return (<>
    <h1>Tools for {field.name.toLowerCase()}</h1>
    <ul className="rooms">
      {tools.map((id) => <li key={id}><Link href={`/tools/${id}`}><Figure name={id === "khata" ? "sale" : id === "documents" ? "find" : "price"} size={32} /><strong>{TOOLS[id][0]}</strong><span>{TOOLS[id][1]}</span></Link></li>)}
      <li><Link href="/daybook"><Figure name="sale" size={32} /><strong>Day book</strong><span>Sales, expenses, credit and what to reorder</span></Link></li>
    </ul>
    <h2>Messages to send</h2>
    {field.trades.map((slug) => <div key={slug} className="message-block"><h3>{tradeBySlug(slug)!.name}</h3><CopyText text={tradeBySlug(slug)!.message} /></div>)}
  </>);
}
