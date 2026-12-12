/** Is each source still answering? Read from the record of past runs. */
import type { DatabaseSync } from "node:sqlite";

export function sourceHealth(d: DatabaseSync, now = new Date()) {
  const rows = d.prepare("SELECT source_id AS source, status, error, COALESCE(finished_at, started_at) AS at FROM source_runs WHERE status IN ('ok','error') ORDER BY id DESC").all() as { source: string; status: string; error: string | null; at: string }[];
  const seen = new Map<string, { source: string; lastOk: string | null; failing: boolean; error: string | null }>();
  for (const r of rows) {
    const x = seen.get(r.source) ?? { source: r.source, lastOk: null, failing: r.status === "error", error: r.status === "error" ? r.error : null };
    if (!x.lastOk && r.status === "ok") x.lastOk = r.at;
    seen.set(r.source, x);
  }
  return [...seen.values()].map((x) => ({ ...x, stale: !x.lastOk || now.getTime() - new Date(x.lastOk).getTime() > 26 * 3600_000 }));
}
