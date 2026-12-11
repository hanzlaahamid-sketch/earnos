import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { assertSafeUrl } from "./security/url.ts";
import { uploadDir, NAME, TYPES } from "./uploads.ts";
import { sessionSecret } from "./secret.ts";

/**
 * Connectors send one of the owner's posts to another service, only when the owner asks.
 * Keys are typed by the owner, stored encrypted next to the database, and never shown again or given to the AI.
 */
export const CONNECTORS = {
  telegram: { label: "Telegram channel or group", help: "In Telegram, message @BotFather, create a bot, and add it to your channel as an admin.", fields: [["token", "Bot token", "password"], ["chat", "Channel, like @mychannel", "text"]] },
  discord: { label: "Discord channel", help: "Channel settings → Integrations → Webhooks → New webhook → Copy URL.", fields: [["url", "Webhook URL", "password"]] },
  wordpress: { label: "WordPress website", help: "In WordPress: Users → Profile → Application Passwords. Posts arrive there as drafts.", fields: [["site", "Site address, like https://example.com", "url"], ["user", "Username", "text"], ["password", "Application password", "password"]] },
  webhook: { label: "Any other site (Zapier, Make, n8n)", help: "Create a “catch webhook” step there and paste its address. It receives the title and text.", fields: [["url", "Webhook URL", "password"]] },
} as const;
export type ConnectorId = keyof typeof CONNECTORS;
export const isConnector = (x: string): x is ConnectorId => Object.hasOwn(CONNECTORS, x);
type Config = Record<string, string>;

function key(): Buffer {
  if (process.env.VERCEL) return crypto.createHash("sha256").update(sessionSecret()).digest();
  const file = path.join(path.dirname(uploadDir()), "connector.key");
  if (!fs.existsSync(file)) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, crypto.randomBytes(32), { flag: "wx" }); }
  return fs.readFileSync(file);
}
export function seal(value: object, k = key()): string {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", k, iv);
  const data = Buffer.concat([c.update(JSON.stringify(value), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]).toString("base64");
}
export function open(sealed: string, k = key()): Config {
  const b = Buffer.from(sealed, "base64"), d = crypto.createDecipheriv("aes-256-gcm", k, b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8")) as Config;
}

/** Refuses anything that is not the expected kind of address. */
export function checkConfig(id: ConnectorId, f: Config): Config {
  const out: Config = {};
  for (const [name, label] of CONNECTORS[id].fields) {
    out[name] = (f[name] ?? "").trim();
    if (!out[name]) throw new Error(`Fill in: ${label}`);
  }
  if (id === "telegram" && !/^\d+:[\w-]{20,}$/.test(out.token)) throw new Error("That does not look like a bot token");
  if (id === "telegram" && !/^(@\w{4,}|-?\d{5,})$/.test(out.chat)) throw new Error("Channel should look like @mychannel");
  if (id === "discord" && !/^https:\/\/(discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(out.url)) throw new Error("That is not a Discord webhook address");
  if (id === "webhook" && !/^https:\/\/\S+$/.test(out.url)) throw new Error("The address must start with https://");
  if (id === "wordpress") { if (!/^https:\/\/\S+$/.test(out.site)) throw new Error("The site address must start with https://"); out.site = out.site.replace(/\/+$/, ""); }
  return out;
}

export function saveConnector(d: DatabaseSync, id: ConnectorId, f: Config, k?: Buffer) {
  d.prepare("INSERT INTO connectors(id,config) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET config=excluded.config").run(id, seal(checkConfig(id, f), k));
}
export const removeConnector = (d: DatabaseSync, id: string) => { d.prepare("DELETE FROM connectors WHERE id=?").run(id); };
export const connected = (d: DatabaseSync) => (d.prepare("SELECT id FROM connectors").all() as { id: string }[]).map((r) => r.id).filter(isConnector);

export interface Outgoing { title: string; body: string | null; image: string | null; video: string | null }
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function localFile(url: string | null) {
  const name = url?.startsWith("/media/") ? url.slice(7) : "";
  if (!NAME.test(name) || !fs.existsSync(path.join(uploadDir(), name))) return null;
  return { name, blob: new Blob([fs.readFileSync(path.join(uploadDir(), name))], { type: TYPES[name.split(".").pop() as keyof typeof TYPES] }) };
}

/** Sends the post. Errors never include the key or the address. */
export async function send(d: DatabaseSync, id: ConnectorId, post: Outgoing, o: { fetchImpl?: typeof fetch; key?: Buffer; skipDns?: boolean } = {}): Promise<string> {
  const row = d.prepare("SELECT config FROM connectors WHERE id=?").get(id) as { config: string } | undefined;
  if (!row) throw new Error(`${CONNECTORS[id].label} is not connected yet`);
  const c = open(row.config, o.key), f = o.fetchImpl ?? fetch;
  const text = [post.title, post.body].filter(Boolean).join("\n\n");
  let url: string, init: RequestInit;
  if (id === "telegram") {
    const file = localFile(post.video) ?? localFile(post.image);
    if (file) {
      const isVideo = /\.(mp4|webm)$/.test(file.name), fd = new FormData();
      fd.set("chat_id", c.chat); fd.set("caption", text.slice(0, 1000)); fd.set(isVideo ? "video" : "photo", file.blob, file.name);
      url = `https://api.telegram.org/bot${c.token}/${isVideo ? "sendVideo" : "sendPhoto"}`; init = { body: fd };
    } else {
      url = `https://api.telegram.org/bot${c.token}/sendMessage`;
      init = { headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: c.chat, text: text.slice(0, 4000) }) };
    }
  } else if (id === "discord") {
    url = c.url; init = { headers: { "content-type": "application/json" }, body: JSON.stringify({ content: text.slice(0, 1900), allowed_mentions: { parse: [] } }) };
  } else if (id === "webhook") {
    url = c.url; init = { headers: { "content-type": "application/json" }, body: JSON.stringify({ title: post.title, body: post.body ?? "" }) };
  } else {
    url = `${c.site}/wp-json/wp/v2/posts`;
    const content = (post.body ?? "").split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
    init = { headers: { "content-type": "application/json", authorization: `Basic ${Buffer.from(`${c.user}:${c.password}`).toString("base64")}` }, body: JSON.stringify({ title: post.title, content, status: "draft" }) };
  }
  // an address typed by the owner must still be a public one
  if (!o.skipDns) await assertSafeUrl(url, new Set([new URL(url).hostname.toLowerCase()]));
  let res: Response;
  try { res = await f(url, { method: "POST", redirect: "manual", signal: AbortSignal.timeout(60_000), ...init }); }
  catch { throw new Error(`Could not reach ${CONNECTORS[id].label}`); }
  if (!res.ok) throw new Error(`${CONNECTORS[id].label} refused it (${res.status}). Check the details under Connectors.`);
  return id === "wordpress" ? "Saved as a draft on your WordPress site." : `Sent to ${CONNECTORS[id].label}.`;
}
