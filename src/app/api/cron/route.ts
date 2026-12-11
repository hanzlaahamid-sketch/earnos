import { getDb } from "@/lib/db";
import { load, save } from "@/lib/sync";
import { tick } from "@/lib/scheduler";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Called once a day by the host. It needs no secret because calling it again within 20 hours does nothing. */
export async function GET() {
  if (!process.env.VERCEL) return new Response("Not found", { status: 404 });
  await load(0);
  const d = getDb();
  const row = d.prepare("SELECT value FROM app_settings WHERE key='cron'").get() as { value: string } | undefined;
  if (row && Date.now() - Number(row.value) < 20 * 3600_000) return Response.json({ ok: true, skipped: true });
  d.prepare("INSERT INTO app_settings(key,value) VALUES('cron',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(String(Date.now()));
  await tick();
  await save();
  return Response.json({ ok: true });
}
