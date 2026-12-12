import { getDb } from "@/lib/db";
import { load } from "@/lib/sync";
import { sourceHealth } from "@/lib/health";

export const dynamic = "force-dynamic";

/** For uptime checks. Says whether the public sources are fresh; nothing about the owner. */
export async function GET() {
  await load(30_000);
  const sources = sourceHealth(getDb()).filter((s) => s.source === "ppra-active-tenders" || s.source.startsWith("worldbank"));
  const ok = sources.some((s) => !s.stale);
  return Response.json({ ok, sources: sources.map((s) => ({ source: s.source, lastOk: s.lastOk, stale: s.stale, failing: s.failing })) }, { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } });
}
