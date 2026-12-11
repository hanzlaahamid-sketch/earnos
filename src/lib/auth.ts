import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionSecret } from "./secret";
import { load } from "./sync";
import { googleClientId, ownerEmail } from "./google";

const COOKIE = "earnos_session";
const TTL_MS = 8 * 3600_000;
const secret = () => sessionSecret();
export const authConfigured = () => (!!process.env.EARNOS_ADMIN_PASSWORD || (!!googleClientId() && !!ownerEmail())) && secret().length >= 32;

const sign = (payload: string) => crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
const safeEq = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };

export function checkPassword(pw: string): boolean {
  const expected = process.env.EARNOS_ADMIN_PASSWORD ?? "";
  if (!authConfigured() || !expected || !pw) return false;
  const h = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
  return safeEq(h(pw), h(expected));
}

/** Without an address it is the owner's password sign-in. Any other Google address is only a visitor with a name. */
export async function createSession(email = "") {
  const exp = Date.now() + TTL_MS; const role = !email || email === ownerEmail() ? "owner" : "member";
  const p = `${role}.${Buffer.from(email).toString("base64url")}.${exp}`;
  (await cookies()).set(COOKIE, `${p}.${sign(p)}`, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: TTL_MS / 1000 });
}
export async function destroySession() { (await cookies()).delete(COOKIE); }

async function session() {
  if (!authConfigured()) return null;
  const [role, mail, exp, sig] = (await cookies()).get(COOKIE)?.value.split(".") ?? [];
  if (!sig || Number(exp) <= Date.now() || !safeEq(sig, sign(`${role}.${mail}.${exp}`))) return null;
  return { role, email: Buffer.from(mail, "base64url").toString() };
}

export async function signedInEmail() { return (await session())?.email || null; }

export async function isOwner(): Promise<boolean> {
  const v = await session();
  // checked again on every request, so changing OWNER_EMAIL takes effect at once
  const ok = v?.role === "owner" && (!v.email || v.email === ownerEmail());
  if (ok) await load();
  return ok;
}

export async function requireOwner() { if (!(await isOwner())) redirect("/earnos/login"); }

// Login throttling (in-memory; per-process). Supabase Auth replaces this in production.
const attempts = new Map<string, { n: number; first: number }>();
export function loginAllowed(key: string): boolean {
  const a = attempts.get(key); const now = Date.now();
  if (!a || now - a.first > 15 * 60_000) { attempts.set(key, { n: 0, first: now }); return true; }
  return a.n < 5;
}
export const loginFailed = (key: string) => { const a = attempts.get(key); if (a) a.n++; };
