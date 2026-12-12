import type { DatabaseSync } from "node:sqlite";

/** Columns added after the first release. Additive only: existing rows and IDs are never rewritten. */
const COLUMNS: [table: string, name: string, ddl: string][] = [
  ["pipeline", "follow_up_on", "TEXT"],
  ["opportunities", "source_name", "TEXT"],
  ["contacts", "field", "TEXT"],
  ["posts", "video", "TEXT"],
  ["posts", "draft", "INTEGER NOT NULL DEFAULT 0"],
  ["posts", "kind", "TEXT NOT NULL DEFAULT 'post'"],
  ["opportunities", "type", "TEXT NOT NULL DEFAULT 'government_tender'"],
  ["opportunities", "next_action", "TEXT"],
  ["opportunities", "notes", "TEXT"],
  ["opportunities", "verified_at", "TEXT"], // when a person last checked it against the original source
  ["brain_log", "chat_id", "INTEGER NOT NULL DEFAULT 0"],
];

export function addMissingColumns(d: DatabaseSync) {
  for (const [table, name, ddl] of COLUMNS) {
    const have = (d.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name);
    if (have.length && !have.includes(name)) d.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${ddl}`);
  }
}

export function migrate(d: DatabaseSync) {
  d.exec(`
CREATE TABLE IF NOT EXISTS sources(id TEXT PRIMARY KEY, name TEXT, base_url TEXT, method TEXT, paused INTEGER DEFAULT 0, min_interval_min INTEGER DEFAULT 60);
CREATE TABLE IF NOT EXISTS source_runs(id INTEGER PRIMARY KEY AUTOINCREMENT, source_id TEXT, started_at TEXT, finished_at TEXT, status TEXT, fetched INTEGER DEFAULT 0, inserted INTEGER DEFAULT 0, updated INTEGER DEFAULT 0, duplicates INTEGER DEFAULT 0, declared_total INTEGER, error TEXT, trigger TEXT);
CREATE TABLE IF NOT EXISTS opportunities(
  id INTEGER PRIMARY KEY AUTOINCREMENT, source_id TEXT NOT NULL, external_id TEXT NOT NULL, canonical_url TEXT NOT NULL,
  title TEXT, issuer TEXT, office TEXT, location TEXT, module TEXT, sector TEXT, procurement_category TEXT, procurement_type TEXT,
  procurement_method TEXT, nature TEXT, reference_no TEXT, source_status TEXT, status TEXT, published_at TEXT, closes_at TEXT, closing_timezone TEXT,
  estimated_value REAL, currency TEXT, bid_security TEXT, document_fee TEXT, contact_name TEXT, contact_email TEXT,
  verification TEXT, classification_basis TEXT, missing_json TEXT, first_seen_at TEXT, last_checked_at TEXT, last_changed_at TEXT,
  score INTEGER, score_json TEXT, is_test INTEGER DEFAULT 0, UNIQUE(source_id, external_id));
CREATE INDEX IF NOT EXISTS idx_opp_module_status ON opportunities(module, status, closes_at);
CREATE TABLE IF NOT EXISTS evidence(id INTEGER PRIMARY KEY AUTOINCREMENT, opportunity_id INTEGER, url TEXT, excerpt TEXT, fetched_at TEXT, content_hash TEXT);
CREATE TABLE IF NOT EXISTS score_history(id INTEGER PRIMARY KEY AUTOINCREMENT, opportunity_id INTEGER, scored_at TEXT, total INTEGER, breakdown_json TEXT);
CREATE TABLE IF NOT EXISTS change_log(id INTEGER PRIMARY KEY AUTOINCREMENT, opportunity_id INTEGER, changed_at TEXT, field TEXT, old_value TEXT, new_value TEXT);
CREATE TABLE IF NOT EXISTS drafts(id INTEGER PRIMARY KEY AUTOINCREMENT, opportunity_id INTEGER, kind TEXT, recipient TEXT, subject TEXT, body TEXT, status TEXT DEFAULT 'draft', content_hash TEXT, created_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS approvals(id INTEGER PRIMARY KEY AUTOINCREMENT, draft_id INTEGER, action TEXT, recipient TEXT, content_hash TEXT, decision TEXT, decided_at TEXT, consumed_at TEXT, note TEXT);
CREATE TABLE IF NOT EXISTS audit_events(id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, actor TEXT, event TEXT, detail TEXT);
CREATE TABLE IF NOT EXISTS pipeline(opportunity_id INTEGER PRIMARY KEY, stage TEXT DEFAULT 'discovered', notes TEXT, updated_at TEXT);
`);
  d.exec(`
CREATE TABLE IF NOT EXISTS app_settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS saved_searches(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, q TEXT NOT NULL DEFAULT '', type TEXT NOT NULL DEFAULT '', seen_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS contacts(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'client', role TEXT, email TEXT, phone TEXT, location TEXT, source TEXT, source_url TEXT, status TEXT NOT NULL DEFAULT 'new', permission TEXT NOT NULL DEFAULT 'unknown', permission_note TEXT, follow_up_on TEXT, last_contact_at TEXT, notes TEXT, opportunity_id INTEGER, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT, contact_id INTEGER NOT NULL, direction TEXT NOT NULL, channel TEXT NOT NULL, subject TEXT NOT NULL DEFAULT '', body TEXT NOT NULL, status TEXT NOT NULL, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS brain_log(id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, command TEXT NOT NULL, tool TEXT NOT NULL, reply TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS library(id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, image TEXT NOT NULL UNIQUE, creator TEXT, license TEXT NOT NULL, page TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS brain_routines(id INTEGER PRIMARY KEY AUTOINCREMENT, command TEXT NOT NULL, last_run TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, body TEXT, image TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS market_news(id INTEGER PRIMARY KEY AUTOINCREMENT, topic TEXT NOT NULL, title TEXT NOT NULL, url TEXT NOT NULL UNIQUE, source TEXT, published TEXT, seen_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ideas(id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, origin TEXT NOT NULL, text TEXT NOT NULL UNIQUE, done INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS brain_memory(id INTEGER PRIMARY KEY AUTOINCREMENT, fact TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS connectors(id TEXT PRIMARY KEY, config TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS money_entries(id INTEGER PRIMARY KEY AUTOINCREMENT, opportunity_id INTEGER, kind TEXT NOT NULL, amount REAL NOT NULL, currency TEXT NOT NULL, on_date TEXT NOT NULL, note TEXT, created_at TEXT NOT NULL, voided INTEGER NOT NULL DEFAULT 0);
`);
  addMissingColumns(d);
}
