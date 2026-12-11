/**
 * Exports already-imported construction tenders to CSV for manual review. Read-only; no network, no refresh.
 *   npm run export:shortlist            -> exports/construction-shortlist.csv (currently active only)
 *   npm run export:shortlist -- --all   -> include expired/unverified rows
 */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { buildShortlistCsv, type ExportRow } from "../src/lib/export.ts";
import { deriveStatus } from "../src/lib/pipeline/status.ts";

const all = process.argv.includes("--all");
const file = process.env.HUB_DB_PATH ?? path.join(process.cwd(), "data", "hub.db");
if (!fs.existsSync(file)) { console.error(`Database not found at ${file}. Run a refresh from the EarnOS Sources page first.`); process.exit(1); }

const db = new DatabaseSync(file, { readOnly: true });
let rows = db.prepare("SELECT * FROM opportunities WHERE module='construction' AND is_test=0 ORDER BY closes_at ASC").all() as unknown as ExportRow[];
db.close();
if (!all) rows = rows.filter((r) => deriveStatus({ sourceStatus: r.source_status, closesAt: r.closes_at, verification: r.verification as never }) === "active");

const out = path.join(process.cwd(), "exports", "construction-shortlist.csv");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, "﻿" + buildShortlistCsv(rows), "utf8");
console.log(`Wrote ${rows.length} construction tender(s) to ${out}`);
