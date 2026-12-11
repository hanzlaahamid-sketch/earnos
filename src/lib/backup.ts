import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

export const dbPath = () => process.env.HUB_DB_PATH || path.join(process.cwd(), "data", "hub.db");

function assertHealthy(file: string) {
  const d = new DatabaseSync(file, { readOnly: true });
  try {
    const r = d.prepare("PRAGMA integrity_check").get() as { integrity_check: string };
    if (r.integrity_check !== "ok") throw new Error(`${file} failed the integrity check`);
    if (!d.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='opportunities'").get()) throw new Error(`${file} is not a hub database`);
  } finally { d.close(); }
}

/** Consistent single-file copy, safe while the app is running (includes data still in the WAL). */
export function backupDatabase(source: string, dir: string, label = "hub", now = new Date()): string {
  if (!fs.existsSync(source)) throw new Error(`Database not found at ${source}`);
  fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, `${label}-${now.toISOString().replace(/[:.]/g, "-")}.db`);
  const d = new DatabaseSync(source);
  try { d.prepare("VACUUM INTO ?").run(out); } finally { d.close(); }
  assertHealthy(out);
  return out;
}

/** Replaces the live database. Stop the app first. The current data is backed up before it is overwritten. */
export function restoreDatabase(backup: string, target: string, safetyDir: string): string | null {
  if (!fs.existsSync(backup)) throw new Error(`Backup not found at ${backup}`);
  assertHealthy(backup);
  const safety = fs.existsSync(target) ? backupDatabase(target, safetyDir, "before-restore") : null;
  for (const f of [`${target}-wal`, `${target}-shm`]) fs.rmSync(f, { force: true });
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(backup, target);
  return safety;
}
