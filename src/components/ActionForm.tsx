"use client";
import { startTransition, useActionState, useEffect, useRef } from "react";
import type { Result } from "@/app/earnos/work-actions";

/** Submits to a server action, keeps what was typed if it fails, and shows the outcome. */
export function ActionForm({ action, children, className, reset }: { action: (prev: Result, fd: FormData) => Promise<Result>; children: React.ReactNode; className?: string; reset?: boolean }) {
  const [r, act, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (reset && r?.ok) ref.current?.reset(); }, [r, reset]);
  return (
    <form ref={ref} className={className} onSubmit={(e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
      startTransition(() => act(fd));
    }}>
      <fieldset disabled={pending} className="plain">{children}</fieldset>
      <p aria-live="polite" className={r && !r.ok ? "msg bad" : "msg"}>{pending ? "Working…" : r?.message}</p>
      {r?.details?.length ? <ul className="clean meta">{r.details.map((d) => <li key={d}>{d}</li>)}</ul> : null}
    </form>
  );
}
