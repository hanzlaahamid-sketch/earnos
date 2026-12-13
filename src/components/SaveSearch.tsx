"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "./Icon";
import { readAlerts, writeAlerts, withSearch, sameSearch } from "@/lib/alerts-store";

/** Saves the search being looked at, where it is being looked at, and says where to find it again. */
export function SaveSearch({ q, category }: { q: string; category: string }) {
  const [saved, setSaved] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- saved searches exist only in the browser
  useEffect(() => { setSaved(readAlerts().some((a) => sameSearch(a, { q: q.trim(), category }))); }, [q, category]);
  function save() { writeAlerts(withSearch(readAlerts(), q, category)); setSaved(true); }
  return (
    <p className="row" aria-live="polite">
      {saved ? <><span className="meta"><Icon name="check" size={16} /> Search saved.</span><Link href="/alerts">See what is new in it</Link></>
        : <button type="button" className="ghost" onClick={save}><Icon name="bell" size={16} />Save this search</button>}
    </p>
  );
}
