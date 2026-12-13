/**
 * "That didn't work": what a person typed, sent only when they press the button, with numbers and email
 * addresses taken out. Nothing about who they are is kept with it.
 */
import { createHash } from "node:crypto";
import { create, get, list } from "./box";
import { scrub } from "./scrub";

export interface Stuck { said: string; got: string; on: string }
const DAY_LIMIT = 100;

/** The same sentence is kept once a day, and a day holds only so many, so nobody can fill the storage. */
export async function report(said: string, got: string, now = new Date()): Promise<boolean> {
  const clean = scrub(said).slice(0, 200).trim();
  if (clean.length < 2) throw new Error("There is nothing to send.");
  const on = now.toISOString().slice(0, 10);
  if ((await list("stuck/", 1000)).filter((n) => n.startsWith(on)).length >= DAY_LIMIT) return false;
  await create(`stuck/${on}-${createHash("sha256").update(clean.toLowerCase()).digest("hex").slice(0, 16)}.json`, { said: clean, got: scrub(got).slice(0, 120), on } satisfies Stuck);
  return true;
}

export async function reports(limit = 100): Promise<Stuck[]> {
  const names = await list("stuck/", limit);
  return (await Promise.all(names.map((n) => get<Stuck>(`stuck/${n}`)))).filter((x): x is Stuck => !!x);
}
