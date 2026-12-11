/**
 * npm run build && npm run demo  ->  http://localhost:3217
 * Runs the app on a fresh COPY of your data with a local demo password, so nothing you try changes the real database.
 * The password is generated once and kept in data/demo/login.txt (git-ignored). Automatic source checking is off.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { backupDatabase, dbPath } from "../src/lib/backup.ts";

const dir = path.join(process.cwd(), "data", "demo");
fs.mkdirSync(dir, { recursive: true });
const loginFile = path.join(dir, "login.txt");
if (!fs.existsSync(loginFile)) fs.writeFileSync(loginFile, crypto.randomBytes(9).toString("base64url"));
// "npm run demo -- --keep" reopens the last demo copy, with whatever you added to it.
const old = fs.readdirSync(dir).filter((f) => f.startsWith("demo-") && f.endsWith(".db")).sort();
const keep = process.argv.includes("--keep") && old.length > 0;
if (!keep) for (const f of fs.readdirSync(dir)) if (f.startsWith("demo-")) fs.rmSync(path.join(dir, f), { force: true });
const db = keep ? path.join(dir, old[old.length - 1]) : fs.existsSync(dbPath()) ? backupDatabase(dbPath(), dir, "demo") : path.join(dir, "demo-empty.db");

console.log(`Demo on http://localhost:3217  (sign in at /earnos with the password in ${loginFile})`);
spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3217"], {
  stdio: "inherit",
  env: { ...process.env, HUB_DB_PATH: db, EARNOS_NO_SCHEDULER: "1", EARNOS_ADMIN_PASSWORD: fs.readFileSync(loginFile, "utf8").trim(), EARNOS_SESSION_SECRET: crypto.randomBytes(32).toString("hex"), JOB_SECRET: crypto.randomBytes(24).toString("hex") },
});
