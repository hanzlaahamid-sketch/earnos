/**
 * What a visitor follows, hides and watches. Kept as small cookies in their own browser, so the feed can
 * be ordered for them without an account and without storing anything about them on the server.
 */
export interface Added { id: string; name: string }
export interface Prefs { added: Added[]; hidden: string[]; taste: Record<string, number>; seen: string[] }
export const NO_PREFS: Prefs = { added: [], hidden: [], taste: {}, seen: [] };
export const CHANNEL_ID = /^UC[\w-]{22}$/;
const VIDEO_ID = /^[\w-]{11}$/;

const plain = (v: string) => { try { return decodeURIComponent(v); } catch { return ""; } };

export function readPrefs(get: (name: string) => string | undefined): Prefs {
  const parts = (name: string) => plain(get(name) ?? "").split("|").filter(Boolean);
  return {
    added: parts("earnos_added").map((p) => p.split("~")).filter(([id, name]) => CHANNEL_ID.test(id) && name).map(([id, name]) => ({ id, name: name.slice(0, 60) })).slice(0, 15),
    hidden: parts("earnos_hidden").filter((id) => CHANNEL_ID.test(id)).slice(0, 40),
    taste: Object.fromEntries(parts("earnos_taste").map((p) => p.split(":")).filter(([id, n]) => CHANNEL_ID.test(id) && Number(n) > 0).map(([id, n]) => [id, Number(n)])),
    seen: parts("earnos_seen").filter((id) => VIDEO_ID.test(id)).slice(-60),
  };
}

export const cookieValues = (p: Prefs) => ({
  earnos_added: p.added.slice(-15).map((a) => `${a.id}~${a.name.replace(/[|~]/g, " ")}`).join("|"),
  earnos_hidden: p.hidden.slice(-40).join("|"),
  earnos_taste: Object.entries(p.taste).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([id, n]) => `${id}:${Math.min(20, n)}`).join("|"),
  earnos_seen: p.seen.slice(-60).join("|"),
});

/** Browser only. */
export const loadPrefs = () => readPrefs((name) => new RegExp(`(?:^|; )${name}=([^;]*)`).exec(document.cookie)?.[1]);
export function storePrefs(p: Prefs) {
  for (const [name, value] of Object.entries(cookieValues(p))) document.cookie = `${name}=${encodeURIComponent(value)};path=/;max-age=${value ? 31_536_000 : 0};samesite=lax`;
}

/** Watching counts towards the channel and marks the video as seen. */
export const watched = (p: Prefs, video: string, channel: string): Prefs => (p.seen.includes(video) ? p : { ...p, seen: [...p.seen, video].slice(-60), taste: { ...p.taste, [channel]: (p.taste[channel] ?? 0) + 1 } });
