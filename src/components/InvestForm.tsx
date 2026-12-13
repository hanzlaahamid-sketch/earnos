"use client";
import { useActionState } from "react";
import { askToInvest } from "@/app/account-actions";

export function InvestForm() {
  const [state, act, pending] = useActionState(askToInvest, undefined);
  if (state?.ok) return <p role="status" className="notice">{state.message}</p>;
  return (
    <form action={act} className="card invest-form">
      <label htmlFor="i-name">Your name</label><input id="i-name" name="name" required maxLength={80} autoComplete="name" />
      <label htmlFor="i-contact">Email or phone</label><input id="i-contact" name="contact" required maxLength={120} autoComplete="email" />
      <label htmlFor="i-message">What would you like to know or offer?</label><textarea id="i-message" name="message" rows={4} maxLength={1000} />
      <p className="trap" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></p>
      {state && <p role="alert" className="msg bad">{state.message}</p>}
      <button disabled={pending}>{pending ? "Sending…" : "Send my details"}</button>
      <p className="meta">Your details are used only to reply to you about this. See the privacy page.</p>
    </form>
  );
}
