/**
 * Small records that many people write at once: messages, notices, profiles. Each is its own file, so two
 * writes can never overwrite each other. Online they sit in the private storage bucket; on this computer, in a folder.
 */
import fs from "node:fs";
import path from "node:path";
import { cloudOn } from "./cloud";

const BUCKET = "earnos";
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "";
const call = (route: string, init: RequestInit = {}) => fetch(`${process.env.SUPABASE_URL}/storage/v1/${route}`, { ...init, cache: "no-store", signal: AbortSignal.timeout(15_000), headers: { apikey: key(), authorization: `Bearer ${key()}`, ...init.headers } });
const folder = () => process.env.BOX_DIR || path.join(path.dirname(process.env.HUB_DB_PATH || path.join(process.cwd(), "data", "hub.db")), "box");
// only names this site builds itself ever reach the disk or the bucket
const safe = (p: string) => { if (!/^[a-z0-9/_-]+(\.json)?\/?$/.test(p) || p.includes("..")) throw new Error("Bad record name"); return p; };

export async function put(name: string, value: unknown) {
  const body = JSON.stringify(value);
  if (cloudOn()) {
    const r = await call(`object/${BUCKET}/${safe(name)}`, { method: "POST", body, headers: { "content-type": "application/json", "x-upsert": "true" } });
    if (!r.ok) throw new Error(`Saving failed (${r.status})`);
    return;
  }
  if (process.env.VERCEL) throw new Error("Storage is not set up, so this cannot be saved.");
  const file = path.join(folder(), safe(name));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, body);
}

/** Writes a record only if there is none: the storage itself refuses, so a failed read can never lead to overwriting. */
export async function create(name: string, value: unknown): Promise<boolean> {
  const body = JSON.stringify(value);
  if (cloudOn()) {
    const r = await call(`object/${BUCKET}/${safe(name)}`, { method: "POST", body, headers: { "content-type": "application/json", "x-upsert": "false" } });
    if (r.ok) return true;
    if (r.status === 409 || /exists|duplicate/i.test(await r.text())) return false;
    throw new Error(`Saving failed (${r.status})`);
  }
  if (process.env.VERCEL) throw new Error("Storage is not set up, so this cannot be saved.");
  const file = path.join(folder(), safe(name));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  try { fs.writeFileSync(file, body, { flag: "wx" }); return true; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === "EEXIST") return false; throw e; }
}

export async function get<T>(name: string): Promise<T | null> {
  try {
    if (!cloudOn()) return JSON.parse(fs.readFileSync(path.join(folder(), safe(name)), "utf8")) as T;
    const r = await call(`object/${BUCKET}/${safe(name)}`);
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
}

/** Names directly under a folder, newest first. */
export async function list(prefix: string, limit = 100): Promise<string[]> {
  if (!cloudOn()) {
    try { return fs.readdirSync(path.join(folder(), safe(prefix))).sort().reverse().slice(0, limit); } catch { return []; }
  }
  const r = await call(`object/list/${BUCKET}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefix: safe(prefix), limit, sortBy: { column: "name", order: "desc" } }) });
  if (!r.ok) throw new Error(`Storage did not answer (${r.status})`);
  return ((await r.json()) as { name: string }[]).map((x) => x.name);
}
