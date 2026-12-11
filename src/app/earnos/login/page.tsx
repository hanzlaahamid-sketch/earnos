import { GoogleButton } from "@/components/GoogleButton";
import { googleClientId } from "@/lib/google";
import { PasswordForm } from "./PasswordForm";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default function Login() {
  const id = googleClientId(), password = !!process.env.EARNOS_ADMIN_PASSWORD;
  return (<div className="card" style={{ maxWidth: 380, margin: "40px auto" }}><h1 style={{ fontSize: "1.4rem" }}>Sign in</h1>
    {id && <GoogleButton clientId={id} />}
    {password && <PasswordForm />}
    {!id && !password && <p className="meta">Sign-in is not set up yet.</p>}
  </div>);
}
