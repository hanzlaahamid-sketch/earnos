/** Checks a "Sign in with Google" token with Google and returns the verified address. */
export const ownerEmail = (env = process.env) => (env.OWNER_EMAIL ?? "").trim().toLowerCase();
export const googleClientId = (env = process.env) => (env.GOOGLE_CLIENT_ID ?? "").trim();

export async function verifyGoogle(credential: string, clientId = googleClientId(), fetchImpl: typeof fetch = fetch): Promise<string | null> {
  if (!clientId || !credential || credential.length > 4000) return null;
  const r = await fetchImpl(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!r.ok) return null;
  const t = (await r.json()) as { aud?: string; iss?: string; email?: string; email_verified?: string | boolean; exp?: string | number };
  const good = t.aud === clientId && (t.iss === "accounts.google.com" || t.iss === "https://accounts.google.com") && String(t.email_verified) === "true" && Number(t.exp) * 1000 > Date.now();
  return good && t.email ? t.email.toLowerCase() : null;
}
