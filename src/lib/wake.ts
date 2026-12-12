/**
 * A backstop for the hourly job: if a visitor arrives and the last round is overdue, start one after their page has
 * been sent. The round itself refuses to run twice within 55 minutes.
 */
import type { DatabaseSync } from "node:sqlite";

let tried = 0;

export function overdue(d: DatabaseSync, now = Date.now()) {
  const last = Number((d.prepare("SELECT value FROM app_settings WHERE key='cron'").get() as { value: string } | undefined)?.value ?? 0);
  return now - last > 75 * 60_000 && now - tried > 10 * 60_000;
}

export async function wake(origin: string, now = Date.now(), fetchImpl: typeof fetch = fetch) {
  tried = now;
  try { await fetchImpl(`${origin}/api/cron`, { cache: "no-store", signal: AbortSignal.timeout(280_000) }); } catch { /* the next visitor tries again */ }
}
