import "server-only";
import { getDb } from "./db";
import { getSettings } from "./settings";
import { refreshPpra } from "./refresh";
import { refreshAllFeeds, refreshWorldBank } from "./refresh-feeds";
import { runDueRoutines } from "./brain/run";
import { placeFromTz } from "./geo/place";
import { runRadar } from "./radar";
import { aiName, askAi } from "./brain/ai";

/** One round of due routines and source checks. On the owner's computer a timer calls it; online, a daily job does. */
export async function tick() {
  try {
    await runRadar(getDb(), { ask: aiName() ? (p) => askAi(p, true) : null });
    const s = getSettings(getDb());
    await runDueRoutines(placeFromTz(Intl.DateTimeFormat().resolvedOptions().timeZone, s.country || s.detected || undefined));
    if (!s.autoRefresh) return;
    const cc = s.country || s.detected;
    if (!cc || cc === "PK") await refreshPpra("schedule", { pages: s.ppraPages });
    if (cc) await refreshWorldBank(cc, "schedule");
    await refreshAllFeeds("schedule");
  } catch (e) { console.error("Scheduled refresh failed:", (e as Error).message); }
}
export function startScheduler() {
  const g = globalThis as { earnosScheduler?: boolean };
  if (g.earnosScheduler || process.env.EARNOS_NO_SCHEDULER || process.env.VERCEL) return;
  g.earnosScheduler = true;
  setTimeout(tick, 20_000).unref();
  setInterval(tick, 15 * 60_000).unref();
}
