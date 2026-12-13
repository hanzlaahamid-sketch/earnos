import { getDb } from "@/lib/db";
import { load, save, backupDaily } from "@/lib/sync";
import { tick } from "@/lib/scheduler";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Called about hourly. It needs no secret because calling it again within 55 minutes does nothing. */
export async function GET() {
  if (!process.env.VERCEL) return new Response("Not found", { status: 404 });
  await load(0);
  const d = getDb();
  const row = d.prepare("SELECT value FROM app_settings WHERE key='cron'").get() as { value: string } | undefined;
  if (row && Date.now() - Number(row.value) < 55 * 60_000) return Response.json({ ok: true, skipped: true });
  d.prepare("INSERT INTO app_settings(key,value) VALUES('cron',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(String(Date.now()));
  // saved before the slow part, so calls arriving meanwhile see that this round is taken
  await save(true);
  await tick();
  // if the owner changed something while the sources were being read, theirs wins and this round is dropped
  await save(true);
  try { await backupDaily(); } catch (e) { console.error("Daily copy failed:", (e as Error).message); }
  return Response.json({ ok: true });
}
