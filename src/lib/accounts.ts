/**
 * A second way in for people without Google: a username and password. No email is taken, so an account can
 * never be mistaken for, or used to claim, somebody's Google address. The other side of that: a forgotten
 * password cannot be recovered. Passwords are kept only as scrypt hashes.
 */
import crypto from "node:crypto";
import { promisify } from "node:util";
import { get, put, create } from "./box";

const scrypt = promisify(crypto.scrypt) as (password: string, salt: string, length: number) => Promise<Buffer>;
export const USERNAME = /^[a-z0-9_-]{3,24}$/;
/** The address a username signs in as. It is not a real mailbox. */
export const userAddress = (username: string) => `${username}@users.earnos`;
const tidy = (username: unknown) => String(username ?? "").trim().toLowerCase();
const hashed = (text: string) => crypto.createHash("sha256").update(text).digest("hex").slice(0, 32);

// one key's tries are counted one at a time, so a burst cannot slip past the limit
const turns = new Map<string, Promise<unknown>>();
export function allow(kind: string, key: string, max: number, minutes: number, now = Date.now()): Promise<boolean> {
  const name = `limit/${kind}/${hashed(key)}-${Math.floor(now / (minutes * 60_000))}.json`;
  const next = (turns.get(name) ?? Promise.resolve()).then(async () => {
    const n = (await get<{ n: number }>(name))?.n ?? 0;
    if (n >= max) return false;
    await put(name, { n: n + 1 });
    return true;
  });
  const settled = next.catch(() => {});
  turns.set(name, settled);
  void settled.then(() => { if (turns.get(name) === settled) turns.delete(name); });
  return next;
}

interface Account { salt: string; hash: string; at: number }
const fileOf = (username: string) => `user/${username}.json`;
const making = new Set<string>();

export async function signUp(username: unknown, password: unknown, ip: string): Promise<string> {
  const name = tidy(username), secret = String(password ?? "");
  if (!USERNAME.test(name)) throw new Error("A username is 3 to 24 letters, numbers, - or _");
  if (/earn-?_?os|admin|owner|support|official/.test(name)) throw new Error("Choose another username: that one is reserved");
  if (secret.length < 8 || secret.length > 100) throw new Error("Use a password of at least 8 characters");
  if (!(await allow("signup", ip, 5, 1440)) || !(await allow("signup", "everyone", 200, 1440))) throw new Error("Too many new accounts just now. Try again tomorrow.");
  if (making.has(name) || (await get(fileOf(name)))) throw new Error("That username is taken");
  making.add(name);
  try {
    const salt = crypto.randomBytes(16).toString("hex");
    const made = await create(fileOf(name), { salt, hash: (await scrypt(secret, salt, 64)).toString("hex"), at: Date.now() } satisfies Account);
    if (!made) throw new Error("That username is taken");
  } finally { making.delete(name); }
  return userAddress(name);
}

export async function signIn(username: unknown, password: unknown, ip: string): Promise<string> {
  const name = tidy(username), secret = String(password ?? "").slice(0, 100);
  if (!(await allow("signin", name, 10, 15)) || !(await allow("signin-ip", ip, 40, 15))) throw new Error("Too many tries. Wait 15 minutes.");
  const account = USERNAME.test(name) ? await get<Account>(fileOf(name)) : null;
  // the same work is done whether or not the name exists, so the wait does not give that away
  const given = await scrypt(secret, account?.salt ?? "no-such-account", 64);
  const stored = Buffer.from(account?.hash ?? "", "hex");
  if (!account || stored.length !== given.length || !crypto.timingSafeEqual(stored, given)) throw new Error("That username and password do not match");
  return userAddress(name);
}
