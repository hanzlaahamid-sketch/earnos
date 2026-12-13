import Link from "next/link";
import { GoogleButton } from "@/components/GoogleButton";
import { UsernameForm } from "@/components/UsernameForm";
import { CityLights } from "@/components/CityLights";
import { Brand } from "@/components/Brands";
import { googleClientId } from "@/lib/google";
import { PROVIDERS, ready, type Provider } from "@/lib/oauth";
import { PasswordForm } from "./PasswordForm";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; failed?: string }> }) {
  const { next, failed } = await searchParams;
  const id = googleClientId(), password = !!process.env.EARNOS_ADMIN_PASSWORD;
  return (<div className="gate">
    <CityLights />
    <section className="gate-words">
      <h1>Every window is a business.</h1>
      <p>Yours is waiting. Type your name and watch it light up.</p>
    </section>
    <div className="gate-card">
      <h2>Welcome to EarnOS</h2>
      {failed && <p role="alert" className="msg bad">That sign-in did not go through. Try again.</p>}
      {id && <GoogleButton clientId={id} next={next} />}
      <ul className="providers">{(Object.keys(PROVIDERS) as Provider[]).map((p) => <li key={p}>
        {ready(p) ? <a href={`/api/auth/${p}`}><Brand name={p} />{PROVIDERS[p].name}</a> : <span aria-disabled="true" title="Not switched on yet"><Brand name={p} />{PROVIDERS[p].name}<small>soon</small></span>}
      </li>)}</ul>
      <p className="or"><span>or</span></p>
      <UsernameForm />
      <p className="gate-look"><Link href="/opportunities">Look around without an account</Link></p>
      {password && <details><summary>Owner password</summary><PasswordForm /></details>}
    </div>
  </div>);
}
