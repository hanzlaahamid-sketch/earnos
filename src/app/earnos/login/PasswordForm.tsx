"use client";
import { useActionState } from "react";
import { login } from "../actions";
export function PasswordForm() {
  const [state, act, pending] = useActionState(login, undefined);
  return (
    <form action={act}><label htmlFor="owner-password">Password</label><input id="owner-password" name="password" type="password" autoComplete="current-password" required style={{ width: "100%" }} />
      {state?.error && <p role="alert" style={{ color: "var(--bad)" }}>{state.error}</p>}<p><button disabled={pending}>{pending ? "Checking…" : "Sign in"}</button></p></form>);
}
