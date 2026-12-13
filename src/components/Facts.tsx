"use client";
/** The two facts only the browser knows: today's money in the day book, and whether someone has written. */
import { useEffect, useState } from "react";
import { today, totals, owing, type Entry, type Credit } from "@/lib/daybook";
import { money } from "@/lib/calc";

const read = <T,>(key: string): T[] => { try { const v = JSON.parse(localStorage.getItem(`earnos:${key}`) ?? "[]"); return Array.isArray(v) ? (v as T[]) : []; } catch { return []; } };

export function DayFact() {
  const [text, setText] = useState("Your sales and credit");
  useEffect(() => {
    const entries = read<Entry>("daybook"), khata = read<Credit>("khata");
    const t = totals(entries, khata, today()), due = owing(khata).reduce((sum, d) => sum + d.amount, 0);
    const parts = [t.sales > 0 && `${money(t.sales)} sold today`, due > 0 && `${money(due)} owed to you`].filter(Boolean);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the book lives only in this browser
    setText(parts.join(" · ") || "No sale written yet today");
  }, []);
  return <>{text}</>;
}

export function MessageFact() {
  const [text, setText] = useState("Looking for new messages…");
  useEffect(() => {
    fetch("/api/inbox?poll=1").then((r) => r.json()).then((r: { latest?: { name: string; text: string } | null }) => setText(r.latest ? `${r.latest.name}: ${r.latest.text}` : "Nothing new for you")).catch(() => setText("Talk to other members"));
  }, []);
  return <>{text}</>;
}
