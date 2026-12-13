"use client";
/** Shown until someone has said what they do: three answers, and the whole page arranges itself around them. */
import { useActionState } from "react";
import { saveMe } from "@/app/account-actions";
import { TRADES } from "@/lib/trades";

export function Welcome({ name }: { name: string }) {
  const [state, act, pending] = useActionState(saveMe, undefined);
  return (
    <form action={act} className="welcome" aria-labelledby="welcome-title">
      <h2 id="welcome-title">Make this page yours</h2>
      <label>What should we call you?<input name="name" defaultValue={name} maxLength={40} autoComplete="given-name" /></label>
      <label>What do you do?<select name="trade" required defaultValue=""><option value="" disabled>Choose your work</option>{TRADES.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</select></label>
      <label>Your city<input name="city" maxLength={60} autoComplete="address-level2" /></label>
      <button disabled={pending}>{pending ? "Setting up…" : "Set up my page"}</button>
      {state && <p role="status" className={state.ok ? "msg" : "msg bad"}>{state.message}</p>}
    </form>
  );
}
