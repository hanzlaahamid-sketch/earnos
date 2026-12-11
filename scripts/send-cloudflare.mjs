// Run this yourself: node scripts/send-cloudflare.mjs
// First put CF_ACCOUNT_ID and CF_API_TOKEN in .env.local. This sends them to your own Vercel project without printing them.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
process.loadEnvFile(".env.local");
// started from "Add Cloudflare.bat" it asks for anything missing and keeps it in .env.local
if (process.stdin.isTTY) {
  const ask = (await import("node:readline/promises")).createInterface({ input: process.stdin, output: process.stdout });
  for (const [name, label] of [["CF_ACCOUNT_ID", "Account ID"], ["CF_API_TOKEN", "API token"]]) {
    if (process.env[name]) continue;
    const value = (await ask.question(`Paste your Cloudflare ${label}, then press Enter: `)).trim();
    if (value) { process.env[name] = value; fs.appendFileSync(".env.local", `\n${name}=${value}\n`); }
  }
  ask.close();
}
const missing = ["CF_ACCOUNT_ID", "CF_API_TOKEN"].filter((k) => !process.env[k]);
if (missing.length) { console.log(`Add these lines to .env.local first: ${missing.join(", ")}`); process.exit(1); }
// the Vercel tool cannot read a computer name containing emoji
const preload = path.join(os.tmpdir(), "vercel-host.cjs");
fs.writeFileSync(preload, 'require("os").hostname = () => "dev-pc";');
const env = { ...process.env, NODE_OPTIONS: `--require "${preload.replace(/\\/g, "/")}"` };
const ok = ["CF_ACCOUNT_ID", "CF_API_TOKEN"].every((name) => spawnSync(`vercel env add ${name} production --force --sensitive`, { shell: true, input: process.env[name], stdio: ["pipe", "inherit", "inherit"], env }).status === 0);
console.log(ok ? "Done. Now tell Claude: done" : "That did not work. Show Claude the message above.");
