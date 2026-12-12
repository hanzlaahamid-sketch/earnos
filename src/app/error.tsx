"use client";
import { useEffect } from "react";
import Link from "next/link";

/** A page failed: say so plainly, offer another try, never show internal details. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="card empty">
      <h1>Something went wrong</h1>
      <p>This page could not be shown. Your saved information is not affected.</p>
      <p className="row" style={{ justifyContent: "center" }}><button type="button" onClick={() => retry()}>Try again</button><Link href="/">Go to the home page</Link></p>
    </div>
  );
}
