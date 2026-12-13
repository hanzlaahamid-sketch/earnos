"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { TRADES } from "@/lib/trades";
import { TRADE_ICONS } from "@/lib/icons";
import { Icon } from "./Icon";
import { remember } from "@/lib/remember";

/** The one question asked: what do you do? The answer is a cookie in this browser, nothing else. */
export function TradePicker() {
  const router = useRouter();
  const [busy, start] = useTransition();
  const pick = (slug: string) => { remember("earnos_trade", slug); start(() => router.refresh()); };
  return <div className="browse" aria-busy={busy}>{TRADES.map((t) => <button key={t.slug} type="button" className="choice" onClick={() => pick(t.slug)}><Icon name={TRADE_ICONS[t.slug] ?? "bulb"} size={20} /><strong>{t.name}</strong><span>{t.line}</span></button>)}</div>;
}

export function ChangeTrade() {
  const router = useRouter();
  return <button type="button" className="ghost" onClick={() => { remember("earnos_trade", ""); router.refresh(); }}>Change my work</button>;
}
