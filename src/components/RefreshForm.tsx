"use client";
import { useActionState } from "react";
import { runRefresh } from "@/app/earnos/actions";
export function RefreshForm() {
  const [r, act, pending] = useActionState(runRefresh, null);
  return (<form action={act} className="row"><div><label htmlFor="pages">Pages (50 tenders each)</label><select id="pages" name="pages" defaultValue="1"><option>1</option><option>2</option><option>3</option></select></div>
    <button disabled={pending}>{pending ? "Fetching from PPRA… (can take ~30s)" : "Refresh from PPRA now"}</button>
    <span aria-live="polite">{r && (r.ok ? `Done: ${r.fetched} fetched, ${r.inserted} new, ${r.updated} updated.` : `Not run: ${r.error}`)}</span></form>);
}
