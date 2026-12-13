"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { TRADES } from "@/lib/trades";
import { remember } from "@/lib/remember";

export function ForYouForm({ cities }: { cities: string[] }) {
  const router = useRouter();
  const [trade, setTrade] = useState("");
  const [city, setCity] = useState("");
  const [busy, start] = useTransition();
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!trade) return;
    remember("earnos_trade", trade); remember("earnos_city", city);
    start(() => router.refresh());
  }
  return (
    <form className="panel foryou" onSubmit={save}>
      <h2>See the tenders for your work</h2>
      <label>Your work<select value={trade} onChange={(e) => setTrade(e.target.value)} required><option value="">Choose…</option>{TRADES.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</select></label>
      <label>Your city<select value={city} onChange={(e) => setCity(e.target.value)}><option value="">Anywhere</option>{cities.map((c) => <option key={c}>{c}</option>)}</select></label>
      <button disabled={!trade || busy}>Show mine</button>
    </form>
  );
}

export function ForgetChoice() {
  const router = useRouter();
  return <button type="button" className="ghost" onClick={() => { remember("earnos_trade", ""); remember("earnos_city", ""); router.refresh(); }}>Change</button>;
}
