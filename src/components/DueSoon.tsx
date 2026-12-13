"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { readSaved, dueSoon, type SavedTender } from "@/lib/saved-store";

/** A quiet reminder for what the visitor saved and has not sent in yet. */
export function DueSoon() {
  const [due, setDue] = useState<SavedTender[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- what is saved only exists in the browser
  useEffect(() => setDue(dueSoon(readSaved()).slice(0, 3)), []);
  if (!due.length) return null;
  return (
    <section className="panel due" aria-labelledby="due-head">
      <h2 id="due-head">Saved by you, closing soon</h2>
      <ul>{due.map((t) => <li key={t.id}>
        <Link href={`/opportunities/${t.id}`}>{t.title}</Link>
        <span>{new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" }).format(new Date(t.closes!))} (GMT+5)</span>
        <a href={`/opportunities/${t.id}/calendar`}>Add to calendar</a>
      </li>)}</ul>
    </section>
  );
}
