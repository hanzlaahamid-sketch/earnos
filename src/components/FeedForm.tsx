"use client";
import { useActionState } from "react";
import { runFeeds } from "@/app/earnos/work-actions";
export function FeedForm() {
  const [r, act, pending] = useActionState(runFeeds, null);
  return (<form action={act}><button disabled={pending}>{pending ? "Checking…" : "Check job feeds now"}</button>
    <ul className="clean meta" aria-live="polite">{r?.details?.map((d) => <li key={d}>{d}</li>)}</ul></form>);
}
