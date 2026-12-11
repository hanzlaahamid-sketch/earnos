import "server-only";
import { getDb, audit } from "./db";
import { FEEDS, type Feed } from "./sources/feeds";
import { storeFeedItems, storeNotices } from "./feed-store";
import { parseWorldBank, worldBankUrl, worldBankName, WB_TYPES, type Notice } from "./sources/worldbank";
import { countryName } from "./geo/place";
import { politeFetchText } from "./security/fetcher";
import { getSettings } from "./settings";

const busy = new Set<string>();
/** Never more than once per 6 hours per feed, manual or scheduled: the feeds' terms allow about 4 reads a day. */
export async function refreshFeed(feed: Feed, trigger: "manual" | "schedule") {
  const db = getDb(); const s = getSettings(db);
  if (!s[feed.id]) return { ok: false as const, error: `${feed.name} is switched off in Settings` };
  if (busy.has(feed.id)) return { ok: false as const, error: "A refresh is already running" };
  const recent = db.prepare("SELECT 1 FROM source_runs WHERE source_id=? AND started_at > ?").get(feed.id, new Date(Date.now() - s.intervalHours * 3600_000).toISOString());
  if (recent) return { ok: false as const, error: `${feed.name} was read less than ${s.intervalHours} h ago` };
  busy.add(feed.id);
  const runId = Number(db.prepare("INSERT INTO source_runs(source_id,started_at,status,trigger) VALUES(?,?,'running',?)").run(feed.id, new Date().toISOString(), trigger).lastInsertRowid);
  try {
    const items = feed.parse(await politeFetchText(feed.url, { accept: "application/json", retries: 1 }));
    const r = storeFeedItems(db, feed, items, s.keywords);
    db.prepare("UPDATE source_runs SET status='ok',finished_at=?,fetched=?,inserted=?,updated=? WHERE id=?").run(new Date().toISOString(), items.length, r.inserted, r.updated, runId);
    audit("source_refresh_ok", { source: feed.id, fetched: items.length, ...r }, trigger);
    return { ok: true as const, fetched: items.length, ...r };
  } catch (e) {
    const msg = (e as Error).message;
    db.prepare("UPDATE source_runs SET status='error',finished_at=?,error=? WHERE id=?").run(new Date().toISOString(), msg, runId);
    audit("source_refresh_failed", { source: feed.id, msg }, trigger);
    return { ok: false as const, error: msg };
  } finally { busy.delete(feed.id); }
}
export const refreshAllFeeds = async (trigger: "manual" | "schedule") => {
  const out: { name: string; result: Awaited<ReturnType<typeof refreshFeed>> }[] = [];
  for (const f of FEEDS) out.push({ name: f.name, result: await refreshFeed(f, trigger) });
  return out;
};

/** Open World Bank notices for one country, at most once per interval. */
export async function refreshWorldBank(cc: string, trigger: "manual" | "schedule") {
  if (!/^[A-Z]{2}$/.test(cc)) return { ok: false as const, error: "Country not detected yet" };
  const db = getDb(); const id = `worldbank-${cc}`; const name = countryName(cc);
  if (busy.has(id)) return { ok: false as const, error: "A refresh is already running" };
  const hours = getSettings(db).intervalHours;
  if (db.prepare("SELECT 1 FROM source_runs WHERE source_id=? AND status='ok' AND started_at > ?").get(id, new Date(Date.now() - hours * 3600_000).toISOString())) return { ok: false as const, error: `${name} was read less than ${hours} h ago` };
  busy.add(id);
  const runId = Number(db.prepare("INSERT INTO source_runs(source_id,started_at,status,trigger) VALUES(?,?,'running',?)").run(id, new Date().toISOString(), trigger).lastInsertRowid);
  try {
    const items: Notice[] = [];
    for (const type of WB_TYPES) items.push(...parseWorldBank(await politeFetchText(worldBankUrl(worldBankName(cc, name), type), { accept: "application/json", retries: 1, timeoutMs: 40_000 })));
    const found = storeNotices(db, items, name);
    db.prepare("UPDATE source_runs SET status='ok',finished_at=?,fetched=?,inserted=?,updated=? WHERE id=?").run(new Date().toISOString(), items.length, found.inserted, found.updated, runId);
    audit("source_refresh_ok", { source: id, fetched: items.length, ...found }, trigger);
    return { ok: true as const, fetched: items.length, ...found };
  } catch (e) {
    const msg = (e as Error).message;
    db.prepare("UPDATE source_runs SET status='error',finished_at=?,error=? WHERE id=?").run(new Date().toISOString(), msg, runId);
    return { ok: false as const, error: msg };
  } finally { busy.delete(id); }
}
