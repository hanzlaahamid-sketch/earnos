"use client";
import { useActionState } from "react";
import { login } from "../actions";
export default function Login() {
  const [state, act, pending] = useActionState(login, undefined);
  return (<div className="card" style={{ maxWidth: 380, margin: "40px auto" }}><h1 style={{ fontSize: "1.4rem" }}>Owner sign-in</h1>
    <form action={act}><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required style={{ width: "100%" }} />
      {state?.error && <p role="alert" style={{ color: "var(--bad)" }}>{state.error}</p>}<p><button disabled={pending}>{pending ? "Checking…" : "Sign in"}</button></p></form></div>);
}
