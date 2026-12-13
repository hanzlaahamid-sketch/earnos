/**
 * Online, the host's disk is temporary, so the database file and uploads are kept in a private Supabase Storage
 * bucket: fetched when they change, saved after the owner changes something. One owner only: if two servers
 * save at the same moment, the later one wins.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";

const BUCKET = "earnos";
export const onlineFile = () => path.join(os.tmpdir(), "earnos-preview.db");
const url = () => process.env.SUPABASE_URL ?? "";
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "";
export const cloudOn = () => !!process.env.VERCEL && !!url() && !!key();

const call = (route: string, init: RequestInit = {}) => fetch(`${url()}/storage/v1/${route}`, { ...init, cache: "no-store", signal: AbortSignal.timeout(20_000), headers: { apikey: key(), authorization: `Bearer ${key()}`, ...init.headers } });
// `synced` stays false until we know what is stored, so a failed read can never lead to overwriting it
let synced = false, version = "", checkedAt = 0, queue: Promise<unknown> = Promise.resolve();
const once = <T>(job: () => Promise<T>) => { const next = queue.then(job, job); queue = next.catch(() => {}); return next; };

const remoteVersion = async () => {
  const r = await call(`object/info/${BUCKET}/hub.db`);
  if (!r.ok) {
    // "nothing stored yet" is different from "could not ask"
    if (r.status === 404 || /not[_ ]?found/i.test(await r.text())) return null;
    throw new Error(`Storage did not answer (${r.status})`);
  }
  const j = (await r.json()) as { etag?: string; last_modified?: string; updated_at?: string; version?: string };
  return j.version ?? j.etag ?? j.last_modified ?? j.updated_at ?? "";
};

/** Brings the newest copy down. `close` releases the open database before the file is replaced. */
export function pull(close: () => void, maxAgeMs = 3000) {
  if (!cloudOn() || Date.now() - checkedAt < maxAgeMs) return Promise.resolve();
  return once(async () => {
    try {
      const remote = await remoteVersion();
      checkedAt = Date.now();
      if (remote === null || remote === version) { synced = true; return; }
      const r = await call(`object/${BUCKET}/hub.db`);
      if (!r.ok) return;
      const next = `${onlineFile()}.next`;
      const got = Buffer.from(await r.arrayBuffer());
      // copies are stored compressed; one saved before that is read as it is
      fs.writeFileSync(next, got[0] === 0x1f && got[1] === 0x8b ? zlib.gunzipSync(got) : got);
      close();
      for (const f of [`${onlineFile()}-wal`, `${onlineFile()}-shm`]) fs.rmSync(f, { force: true });
      fs.renameSync(next, onlineFile());
      version = remote;
      synced = true;
    } catch (e) { console.error("Could not read saved data:", (e as Error).message); }
  });
}

const put = async (name: string, body: Buffer, type: string) => {
  const send = () => call(`object/${BUCKET}/${name}`, { method: "POST", body: new Uint8Array(body), headers: { "content-type": type, "x-upsert": "true" } });
  let r = await send();
  if (!r.ok) {
    // first run: the private bucket does not exist yet
    await call("bucket", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false }) });
    r = await send();
  }
  if (!r.ok) throw new Error(`Saving failed (${r.status})`);
};

const sent = new Set<string>();
/** `snapshot` writes a consistent copy of the open database to the given path. */
export function push(snapshot: (to: string) => void, uploads: string, onlyIfUnchanged = false) {
  if (!cloudOn()) return Promise.resolve();
  return once(async () => {
    if (!synced) throw new Error("Not saved online: the stored copy could not be read. Reload and try again.");
    {
      // a background job must not overwrite what someone saved while it was working
      if (onlyIfUnchanged && ((await remoteVersion()) ?? version) !== version) return;
      const copy = `${onlineFile()}.out`;
      fs.rmSync(copy, { force: true });
      snapshot(copy);
      // compressed to about a twentieth: every server fetches this again after each change, out of a monthly allowance
      await put("hub.db", zlib.gzipSync(fs.readFileSync(copy)), "application/gzip");
      fs.rmSync(copy, { force: true });
      version = (await remoteVersion()) ?? version;
      checkedAt = Date.now();
      for (const name of fs.existsSync(uploads) ? fs.readdirSync(uploads) : []) {
        if (sent.has(name)) continue;
        await put(`uploads/${name}`, fs.readFileSync(path.join(uploads, name)), "application/octet-stream");
        sent.add(name);
      }
    }
  });
}

export async function fetchUpload(name: string, dir: string) {
  if (!cloudOn()) return false;
  const r = await call(`object/${BUCKET}/uploads/${name}`);
  if (!r.ok) return false;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), Buffer.from(await r.arrayBuffer()));
  sent.add(name);
  return true;
}

/** One copy per weekday, so there are always seven days to go back to and nothing to clean up. */
export function keepDaily(snapshot: (to: string) => void, now = new Date()) {
  if (!cloudOn()) return Promise.resolve();
  return once(async () => {
    if (!synced) return;
    const copy = `${onlineFile()}.day`;
    fs.rmSync(copy, { force: true });
    snapshot(copy);
    await put(`backups/hub-${now.getUTCDay()}.db`, fs.readFileSync(copy), "application/octet-stream");
    fs.rmSync(copy, { force: true });
  });
}
