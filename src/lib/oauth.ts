/**
 * Sign in with Microsoft, GitHub or Facebook. Each appears once its two keys are set.
 * These accounts are deliberately NOT matched to anyone by email address: not every provider checks that an
 * address really belongs to the person, and only Google sign-in may ever open the owner's workspace.
 * A person is known by the provider's own number for them.
 */
import crypto from "node:crypto";

export const PROVIDERS = {
  microsoft: { name: "Microsoft", auth: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize", token: "https://login.microsoftonline.com/common/oauth2/v2.0/token", me: "https://graph.microsoft.com/oidc/userinfo", scope: "openid profile", env: "MICROSOFT" },
  github: { name: "GitHub", auth: "https://github.com/login/oauth/authorize", token: "https://github.com/login/oauth/access_token", me: "https://api.github.com/user", scope: "read:user", env: "GITHUB" },
  facebook: { name: "Facebook", auth: "https://www.facebook.com/v19.0/dialog/oauth", token: "https://graph.facebook.com/v19.0/oauth/access_token", me: "https://graph.facebook.com/me?fields=id,name", scope: "public_profile", env: "FACEBOOK" },
} as const;
export type Provider = keyof typeof PROVIDERS;
export const isProvider = (v: string): v is Provider => Object.hasOwn(PROVIDERS, v);
export const keys = (p: Provider, env = process.env) => ({ id: (env[`${PROVIDERS[p].env}_CLIENT_ID`] ?? "").trim(), secret: (env[`${PROVIDERS[p].env}_CLIENT_SECRET`] ?? "").trim() });
export const ready = (p: Provider, env = process.env) => !!keys(p, env).id && !!keys(p, env).secret;

export const random = () => crypto.randomBytes(32).toString("base64url");

export function authorizeUrl(p: Provider, redirect: string, state: string, verifier: string, env = process.env) {
  const u = new URL(PROVIDERS[p].auth);
  u.search = new URLSearchParams({ client_id: keys(p, env).id, redirect_uri: redirect, response_type: "code", scope: PROVIDERS[p].scope, state, code_challenge: crypto.createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256" }).toString();
  return u.toString();
}

/** Exchanges the code and asks the provider who this is. Returns the address the person signs in as here. */
export async function identify(p: Provider, code: string, redirect: string, verifier: string, fetchImpl: typeof fetch = fetch, env = process.env): Promise<{ email: string; name: string }> {
  const { id, secret } = keys(p, env);
  const t = await fetchImpl(PROVIDERS[p].token, { method: "POST", cache: "no-store", signal: AbortSignal.timeout(10_000), headers: { accept: "application/json", "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: id, client_secret: secret, code, redirect_uri: redirect, grant_type: "authorization_code", code_verifier: verifier }) });
  const token = ((await t.json().catch(() => ({}))) as { access_token?: string }).access_token;
  if (!t.ok || !token) throw new Error("The sign-in was not accepted");
  const r = await fetchImpl(PROVIDERS[p].me, { cache: "no-store", signal: AbortSignal.timeout(10_000), headers: { authorization: `Bearer ${token}`, accept: "application/json", "user-agent": "EarnOS" } });
  const who = (await r.json().catch(() => ({}))) as { id?: string | number; sub?: string; name?: string; login?: string };
  const number = String(who.sub ?? who.id ?? "");
  if (!r.ok || !number) throw new Error("The provider did not say who you are");
  const tag = crypto.createHash("sha256").update(number).digest("hex").slice(0, 20);
  return { email: `${tag}@${p}.earnos`, name: String(who.name ?? who.login ?? "").slice(0, 40) };
}
