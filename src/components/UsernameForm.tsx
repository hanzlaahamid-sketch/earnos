"use client";
import { useActionState, useState } from "react";
import { useUsername } from "@/app/account-actions";

export function UsernameForm() {
  const [state, act, pending] = useActionState(useUsername, undefined);
  const [create, setCreate] = useState(false);
  return (
    <form action={act} className="username-form">
      <input type="hidden" name="step" value={create ? "create" : "enter"} />
      <label htmlFor="username">Username</label>
      <input id="username" name="username" autoComplete="username" autoCapitalize="none" required minLength={3} maxLength={24} />
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete={create ? "new-password" : "current-password"} required minLength={create ? 8 : 1} maxLength={100} />
      {create && <p className="meta">At least 8 characters. There is no email on this account, so a forgotten password cannot be recovered.</p>}
      {state && !state.ok && <p role="alert" className="msg bad">{state.message}</p>}
      <button disabled={pending}>{pending ? "One moment…" : create ? "Create my account" : "Sign in"}</button>
      <button type="button" className="link" onClick={() => setCreate(!create)}>{create ? "I already have an account" : "New here? Create an account"}</button>
    </form>
  );
}
