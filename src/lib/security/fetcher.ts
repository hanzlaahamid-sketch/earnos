import { assertSafeUrl } from "./url";

const UA = "OpportunityHubBot/0.1 (public-procurement-reader; contact via site /about)";
const MAX_BYTES = 3_000_000;

export interface FetchOpts { retries?: number; timeoutMs?: number; minIntervalMs?: number; fetchImpl?: typeof fetch; skipDns?: boolean; accept?: string }
const lastHit = new Map<string, number>();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Polite, bounded fetch: SSRF-checked, per-host rate limit, capped retries with backoff, size cap, no redirects off-host. */
export async function politeFetchText(url: string, o: FetchOpts = {}): Promise<string> {
  const { retries = 2, timeoutMs = 20_000, minIntervalMs = 1000, fetchImpl = fetch, accept = "text/html" } = o;
  const u = o.skipDns ? new URL(url) : await assertSafeUrl(url);
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const wait = (lastHit.get(u.hostname) ?? 0) + minIntervalMs - Date.now();
    if (wait > 0) await sleep(wait);
    lastHit.set(u.hostname, Date.now());
    try {
      const res = await fetchImpl(u, { headers: { "user-agent": UA, accept }, redirect: "manual", signal: AbortSignal.timeout(timeoutMs) });
      if (res.status >= 300 && res.status < 400) throw new Error(`Redirect refused (${res.status})`);
      if (res.status === 429 || res.status >= 500) throw new Error(`Retryable HTTP ${res.status}`);
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { fatal: true });
      const buf = await res.arrayBuffer();
      if (buf.byteLength > MAX_BYTES) throw Object.assign(new Error("Response too large"), { fatal: true });
      return new TextDecoder().decode(buf);
    } catch (e) {
      lastErr = e;
      if ((e as { fatal?: boolean }).fatal) break;
      await sleep(Math.min(8000, 1000 * 2 ** attempt));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("fetch failed");
}
