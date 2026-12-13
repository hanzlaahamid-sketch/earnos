"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { money } from "@/lib/calc";

interface Now { owed: number | null; low: number | null; worth: number | null }
const list = (key: string): Record<string, unknown>[] => { try { const v = JSON.parse(localStorage.getItem(`earnos:${key}`) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };

/** The shop's own figures, worked out in the browser from the khata and stock list kept there. */
export function DeskNumbers() {
  const [now, setNow] = useState<Now>({ owed: null, low: null, worth: null });
  useEffect(() => {
    const khata = list("khata"), stock = list("stock");
    const by = new Map<string, number>();
    for (const e of khata) by.set(String(e.name), (by.get(String(e.name)) ?? 0) + (e.gave ? 1 : -1) * Number(e.amount));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- these figures exist only in the browser
    setNow({
      owed: khata.length ? [...by.values()].filter((v) => v > 0).reduce((a, b) => a + b, 0) : null,
      low: stock.length ? stock.filter((i) => Number(i.qty) <= Number(i.low)).length : null,
      worth: stock.length ? stock.reduce((a, i) => a + Number(i.qty) * Number(i.sell), 0) : null,
    });
  }, []);
  const tile = (href: string, label: string, value: string | null, start: string) => <Link href={href} className="figure"><span>{label}</span>{value === null ? <em>{start}</em> : <b>{value}</b>}</Link>;
  return <div className="figures">
    {tile("/tools/khata", "Owed to you", now.owed === null ? null : money(now.owed), "Start your khata")}
    {tile("/tools/stock", "Items running low", now.low === null ? null : String(now.low), "Add your stock")}
    {tile("/tools/stock", "Stock worth", now.worth === null ? null : money(now.worth), "Add your stock")}
  </div>;
}
