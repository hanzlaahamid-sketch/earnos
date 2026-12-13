/**
 * Orders for the person's own computer, carried out by the EarnOS Helper they run there.
 * The website can only ask for the actions named here; the helper checks them again.
 */
import { withoutDevice, openApp } from "./apps";
import { one } from "./agent";

export const HELPER = "http://localhost:47831";
export const HELPER_FILE = "/helper/EarnOS-Helper.cmd";

export type PcAction = "open_app" | "open_folder" | "find_file" | "open_file" | "write_note" | "new_folder" | "web_search" | "volume" | "lock" | "info";
export interface PcOrder { action: PcAction; value: string }
export interface PcAnswer { ok: boolean; text: string; files?: string[]; notFound?: boolean }

export function pcOrder(sentence: string): PcOrder | null {
  const t = withoutDevice(sentence.trim()).trim().replace(/[.!?]+$/, "").replace(/^(?:please |can you |could you |hey |brain,? )+/i, "").replace(/ please$/i, "");
  const is = (p: RegExp) => p.exec(t);
  const order = (action: PcAction, value = ""): PcOrder => ({ action, value: value.trim() });
  let m: RegExpExecArray | null;
  if (is(/^lock(?: (?:my|the))? (?:computer|laptop|pc|screen)$/i)) return order("lock");
  if ((m = is(/^(?:(?:turn|set) )?(?:the )?volume (up|down)$/i) ?? is(/^(?:turn )?(up|down) (?:the )?volume$/i))) return order("volume", m[1].toLowerCase());
  if (is(/^(?:un)?mute(?: (?:the )?(?:volume|sound|computer|laptop))?$/i)) return order("volume", "mute");
  if (is(/^(?:(?:how much|check(?: the| my)?) )?(?:battery|disk space|free space|storage)(?: level| left| status| do i have)?$/i)) return order("info");
  if ((m = is(/^(?:google|search (?:the web|google|online)(?: for)?) (.+)$/i))) return order("web_search", m[1]);
  if ((m = is(/^(?:find|search for) (?:my |the |a )?file (?:called |named )?(.+)$/i) ?? is(/^find (?:my |the )?(.+) file$/i))) return order("find_file", m[1]);
  if ((m = is(/^open (?:file|number|result) (\d{1,2})$/i))) return order("open_file", m[1]);
  if ((m = is(/^(?:write|type) (.+?) (?:in|into) (?:a |the )?note ?pad$/i))) return order("write_note", m[1]);
  if ((m = is(/^(?:make|create) (?:a )?(?:new )?folder (?:called |named )?(.+)$/i))) return order("new_folder", m[1]);
  if ((m = is(/^(?:open|show)(?: me)?(?: the| my)? (desktop|documents|downloads|pictures|music|videos)(?: folder)?$/i))) return order("open_folder", m[1].toLowerCase());
  if ((m = is(/^(?:open|start|launch|run)(?: up)?(?: the| my| a)? ([a-z0-9][a-z0-9 .+-]{1,40}?)(?: app| application| program)?$/i))) {
    // the site's own pages stay the site's
    const here = one(t);
    if (here?.kind === "go" && here.href !== "/notes" && !/calculator/i.test(t)) return null;
    if (openApp(t) === "phone") return null;
    return order("open_app", m[1]);
  }
  return null;
}

/** Several orders in one sentence, only when every part is one. */
export function pcOrders(sentence: string): { order: PcOrder; said: string }[] | null {
  const parts = sentence.split(/\s+(?:and then|and|then)\s+/i).map((p) => p.trim()).filter(Boolean);
  const all = parts.map((said) => ({ said, order: pcOrder(said) }));
  if (all.length && all.every((x) => x.order)) return all as { order: PcOrder; said: string }[];
  const whole = pcOrder(sentence);
  return whole ? [{ said: sentence, order: whole }] : null;
}

const call = (path: string, body: unknown, token?: string) =>
  fetch(HELPER + path, { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(path === "/pair" ? 10_000 : 90_000) });

/** Null means the helper is not running, or the browser would not let the page reach it. */
export async function askComputer(order: PcOrder, token: string): Promise<(PcAnswer & { unpaired?: boolean }) | null> {
  try {
    const r = await call("/do", order, token);
    return { ...((await r.json()) as PcAnswer), unpaired: r.status === 401 };
  } catch { return null; }
}

export async function pairComputer(code: string): Promise<{ token?: string; text: string }> {
  try {
    const r = (await (await call("/pair", { code: code.replace(/\s/g, "") })).json()) as { token?: string; text?: string };
    return { token: r.token, text: r.token ? "Connected" : (r.text ?? "That did not work.") };
  } catch { return { text: "I cannot reach the helper. Open it, and allow access if your browser asks." }; }
}
