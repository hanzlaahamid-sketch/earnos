import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionSecret } from "./secret";
import { load } from "./sync";

const COOKIE = "earnos_session";
const TTL_MS = 8 * 3600_000;
const secret = () => sessionSecret();
export const authConfigured = () => !!process.env.EARNOS_ADMIN_PASSWORD && secret().length >= 32;

const sign = (payload: string) => crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
const safeEq = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };

export function checkPassword(pw: string): boolean {
  const expected = process.env.EARNOS_ADMIN_PASSWORD ?? "";
  if (!authConfigured() || !pw) return false;
  const h = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
  return safeEq(h(pw), h(expected));
}

export async function createSession() {
  const exp = Date.now() + TTL_MS; const p = `owner.${exp}`;
  (await cookies()).set(COOKIE, `${p}.${sign(p)}`, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: TTL_MS / 1000 });
}
export async function destroySession() { (await cookies()).delete(COOKIE); }

export async function isOwner(): Promise<boolean> {
  if (!authConfigured()) return false;
  const v = (await cookies()).get(COOKIE)?.value; if (!v) return false;
  const [who, exp, sig] = v.split(".");
  const ok = who === "owner" && Number(exp) > Date.now() && !!sig && safeEq(sig, sign(`${who}.${exp}`));
  if (ok) await load();
  return ok;
}
/** Call at the top of every private page and server action — the proxy is a convenience, not the security boundary. */
export async function requireOwner() { if (!(await isOwner())) redirect("/earnos/login"); }

// Login throttling (in-memory; per-process). Supabase Auth replaces this in production.
const attempts = new Map<string, { n: number; first: number }>();
export function loginAllowed(key: string): boolean {
  const a = attempts.get(key); const now = Date.now();
  if (!a || now - a.first > 15 * 60_000) { attempts.set(key, { n: 0, first: now }); return true; }
  return a.n < 5;
}
export const loginFailed = (key: string) => { const a = attempts.get(key); if (a) a.n++; };
