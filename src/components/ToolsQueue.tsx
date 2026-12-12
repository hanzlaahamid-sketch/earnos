"use client";
/** What needs attention in the browser-only tools: money owed and stock running out. Read here, sent nowhere. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { money, expiring } from "@/lib/calc";

const read = <T,>(key: string, empty: T): T => { try { return (JSON.parse(localStorage.getItem(`earnos:${key}`) ?? "null") as T) ?? empty; } catch { return empty; } };

export function ToolsQueue() {
  const [lines, setLines] = useState<{ href: string; text: string }[]>([]);
  useEffect(() => {
    const owed = new Map<string, number>();
    for (const e of read<{ name: string; amount: number; gave: boolean }[]>("khata", [])) owed.set(e.name, (owed.get(e.name) ?? 0) + (e.gave ? e.amount : -e.amount));
    const due = [...owed].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const low = read<{ name: string; qty: number; low: number }[]>("stock", []).filter((i) => i.qty <= i.low);
    const out: { href: string; text: string }[] = [];
    if (due.length) out.push({ href: "/tools/khata", text: `Collect ${money(due.reduce((s, [, v]) => s + v, 0))} from ${due.slice(0, 3).map(([n]) => n).join(", ")}${due.length > 3 ? ` and ${due.length - 3} more` : ""}.` });
    if (low.length) out.push({ href: "/tools/stock", text: `Restock ${low.slice(0, 4).map((i) => i.name).join(", ")}${low.length > 4 ? ` and ${low.length - 4} more` : ""}.` });
    const papers = read<{ name: string; expires: string }[]>("documents", []).filter((d) => expiring(d.expires));
    if (papers.length) out.push({ href: "/tools/documents", text: `Renew ${papers.slice(0, 3).map((d) => d.name).join(", ")}.` });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- these records exist only in the browser
    setLines(out);
  }, []);
  if (!lines.length) return null;
  return <><h2>Waiting in your tools</h2><div className="grid">{lines.map((l) => <Link key={l.href} className="card opp" href={l.href}><div className="t">{l.text}</div></Link>)}</div></>;
}
