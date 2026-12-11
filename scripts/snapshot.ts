/**
 * npm run snapshot -> showcase/hub.db, the data the online preview shows.
 * Only public government tenders (without contact names or emails) are copied. No jobs, contacts,
 * money, drafts, messages, keys or chat history ever leave the computer.
 */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { migrate } from "../src/lib/schema.ts";
import { dbPath } from "../src/lib/backup.ts";

const out = path.join(process.cwd(), "showcase", "hub.db");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.rmSync(out, { force: true });
const to = new DatabaseSync(out);
migrate(to);
to.exec(`ATTACH DATABASE '${dbPath().replace(/'/g, "''")}' AS src`);
const columns = (db: string, table: string) => (to.prepare(`PRAGMA ${db}.table_info(${table})`).all() as { name: string }[]).map((c) => c.name);
const copy = (table: string, where: string) => {
  const have = new Set(columns("src", table));
  const cols = columns("main", table).filter((c) => have.has(c)).join(",");
  return Number(to.prepare(`INSERT INTO main.${table}(${cols}) SELECT ${cols} FROM src.${table} WHERE ${where}`).run().changes);
};
const tenders = copy("opportunities", "source_id IN ('ppra-active-tenders','worldbank') AND is_test=0");
to.exec("UPDATE opportunities SET contact_name=NULL, contact_email=NULL, notes=NULL, next_action=NULL, score=NULL, score_json=NULL");
copy("evidence", "opportunity_id IN (SELECT id FROM main.opportunities)");
copy("change_log", "opportunity_id IN (SELECT id FROM main.opportunities)");
copy("source_runs", "(source_id='ppra-active-tenders' OR source_id LIKE 'worldbank-%') AND status='ok'");
const date = new Date().toISOString().slice(0, 10);
to.prepare("INSERT INTO app_settings(key,value) VALUES('site',?)").run(JSON.stringify({ title: "", subtitle: "", announcement: `Early preview. Tender data as of ${date}; check the original notice before acting.` }));
to.exec("DETACH DATABASE src");
to.exec("VACUUM");
to.close();
console.log(`Wrote ${tenders} public tenders to ${out} (${Math.round(fs.statSync(out).size / 1024)} KB)`);
