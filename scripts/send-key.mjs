// Run this yourself: node scripts/send-key.mjs
// Sends the Gemini key in .env.local to your own Vercel project. The key is never printed.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
process.loadEnvFile(".env.local");
const key = process.env.AI_API_KEY;
if (!key) { console.log("There is no AI_API_KEY line in .env.local"); process.exit(1); }
// the Vercel tool cannot read a computer name containing emoji
const preload = path.join(os.tmpdir(), "vercel-host.cjs");
fs.writeFileSync(preload, 'require("os").hostname = () => "dev-pc";');
const r = spawnSync("vercel env add AI_API_KEY production --force --sensitive", { shell: true, input: key, stdio: ["pipe", "inherit", "inherit"], env: { ...process.env, NODE_OPTIONS: `--require "${preload.replace(/\\/g, "/")}"` } });
console.log(r.status === 0 ? "Done. Now tell Claude: done" : "That did not work. Show Claude the message above.");
