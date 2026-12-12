import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/** Hosts this server is allowed to fetch. Source adapters register their host here. */
export const ALLOWED_HOSTS = new Set(["epms.ppra.gov.pk", "remotive.com", "jobicy.com", "search.worldbank.org", "overpass-api.de", "nominatim.openstreetmap.org", "www.freelancer.com", "api.openverse.org", "news.google.com"]);

export function isPrivateIp(ip: string): boolean {
  if (ip.includes(":")) {
    const l = ip.toLowerCase();
    if (l.startsWith("::ffff:")) return isPrivateIp(l.slice(7));
    return l === "::1" || l === "::" || l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe80");
  }
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => Number.isNaN(n))) return true;
  const [a, b] = p;
  return (
    a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) || a >= 224
  );
}

/** Synchronous structural checks (no network). */
export function validateSourceUrl(raw: string, allowed: Set<string> = ALLOWED_HOSTS): URL {
  let u: URL;
  try { u = new URL(raw); } catch { throw new Error("Invalid URL"); }
  if (u.protocol !== "https:") throw new Error("Only https URLs are allowed");
  if (u.username || u.password) throw new Error("Credentials in URL are not allowed");
  if (u.port && u.port !== "443") throw new Error("Non-standard ports are not allowed");
  if (isIP(u.hostname)) throw new Error("IP-literal hosts are not allowed");
  if (!allowed.has(u.hostname.toLowerCase())) throw new Error(`Host not on allowlist: ${u.hostname}`);
  return u;
}

/** Full check: structure + DNS resolution must not point to private ranges. */
export async function assertSafeUrl(raw: string, allowed: Set<string> = ALLOWED_HOSTS): Promise<URL> {
  const u = validateSourceUrl(raw, allowed);
  const addrs = await lookup(u.hostname, { all: true });
  if (addrs.length === 0 || addrs.some((a) => isPrivateIp(a.address))) {
    throw new Error("Host resolves to a non-public address");
  }
  return u;
}

/** Only allow user-supplied outbound links that are plain http(s) (for display, never fetched). */
export function isSafeDisplayLink(raw: string): boolean {
  try { const u = new URL(raw); return u.protocol === "https:" || u.protocol === "http:"; } catch { return false; }
}
