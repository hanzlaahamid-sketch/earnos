"use client";
/** Pops up a new message or notice. It only knows what arrives while the site is open. */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Message } from "@/lib/inbox";
import { Icon } from "./Icon";

const KEY = "earnos:seen-note";
type Pop = Message & { kind: "notice" | "message"; name?: string };

export function Notifier({ signedIn }: { signedIn: boolean }) {
  const [pop, setPop] = useState<Pop | null>(null);
  const path = usePathname();
  const check = useCallback(async () => {
    try {
      const r = (await (await fetch("/api/inbox?poll=1")).json()) as { ok: boolean; notice?: Message | null; latest?: (Message & { name: string }) | null };
      if (!r.ok) return;
      const seen = Number(localStorage.getItem(KEY) ?? 0);
      const items: Pop[] = [];
      if (r.latest) items.push({ ...r.latest, kind: "message" });
      if (r.notice) items.push({ ...r.notice, kind: "notice" });
      const next = items.filter((x) => x.at > seen).sort((a, b) => b.at - a.at)[0];
      if (!next) return;
      setPop(next);
      // the system's own pop-up, when the visitor allowed it and is looking elsewhere
      if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.visibilityState === "hidden") new Notification(next.kind === "notice" ? "EarnOS" : (next.name ?? "EarnOS"), { body: next.text, tag: String(next.at) });
    } catch { /* offline: try again later */ }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- what is new comes from the server
    void check();
    // visitors with no account only look once per visit
    if (!signedIn) return;
    const t = setInterval(() => void check(), 45_000);
    return () => clearInterval(t);
  }, [check, signedIn]);

  if (!pop) return null;
  const close = () => { try { localStorage.setItem(KEY, String(pop.at)); } catch { /* private window */ } setPop(null); };
  return (
    <aside className="toast" role="status">
      <Icon name={pop.kind === "notice" ? "bell" : "chat"} size={18} />
      <p><strong>{pop.kind === "notice" ? "Notice" : pop.name}</strong><span>{pop.text}</span></p>
      {pop.kind === "message" && path !== "/messages" && <Link className="btn" href="/messages" onClick={close}>Open</Link>}
      <button type="button" className="ghost" onClick={close} aria-label="Dismiss"><Icon name="close" size={14} /></button>
    </aside>
  );
}
