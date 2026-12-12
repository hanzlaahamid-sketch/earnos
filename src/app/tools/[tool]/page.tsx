import Link from "next/link";
import { notFound } from "next/navigation";
import { TOOLS, TRADES, type ToolId } from "@/lib/trades";
import { Calculator } from "@/components/Calculators";

const known = (t: string): t is ToolId => Object.hasOwn(TOOLS, t);

export async function generateMetadata({ params }: { params: Promise<{ tool: string }> }) {
  const { tool } = await params;
  return { title: known(tool) ? TOOLS[tool][0] : "Tools" };
}

export default async function Page({ params }: { params: Promise<{ tool: string }> }) {
  const { tool } = await params;
  if (!known(tool)) notFound();
  return (<>
    <p className="meta no-print"><Link href="/tools">All tools</Link></p>
    <h1 className="no-print">{TOOLS[tool][0]}</h1>
    <p className="lede no-print">{TOOLS[tool][1]}. What you type stays in this browser.</p>
    <Calculator tool={tool} />
    <p className="meta no-print">Used by: {TRADES.filter((t) => t.tools.includes(tool)).map((t, i) => <span key={t.slug}>{i ? ", " : ""}<Link href={`/business/${t.slug}`}>{t.name}</Link></span>)}</p>
  </>);
}
