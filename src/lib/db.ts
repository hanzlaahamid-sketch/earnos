import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { migrate } from "./schema";
import { openTo } from "./geo/place";

/**
 * Local development store (SQLite, zero cost). Production persistence targets Supabase Postgres —
 * see supabase/migrations/0001_init.sql. Keep SQL here simple so a Postgres repository is a drop-in.
 */
export { migrate };
let db: DatabaseSync | null = null;
/** Online preview: the host's disk is temporary, so each server instance works on a copy of the public snapshot. */
function previewCopy() {
  const file = path.join(os.tmpdir(), "earnos-preview.db");
  if (!fs.existsSync(file)) fs.copyFileSync(path.join(process.cwd(), "showcase", "hub.db"), file);
  return file;
}
/** Releases the file so a newer copy can take its place. */
export function closeDb() { db?.close(); db = null; }
export function getDb(): DatabaseSync {
  if (db) return db;
  const file = process.env.VERCEL ? previewCopy() : process.env.HUB_DB_PATH ?? path.join(process.cwd(), "data", "hub.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;");
  db.function("open_to", { deterministic: true }, (location, cc) => (openTo(location as string | null, String(cc)) ? 1 : 0));
  migrate(db);
  return db;
}

export const audit = (event: string, detail: unknown, actor = "system") =>
  getDb().prepare("INSERT INTO audit_events(at,actor,event,detail) VALUES(?,?,?,?)").run(new Date().toISOString(), actor, event, JSON.stringify(detail));
