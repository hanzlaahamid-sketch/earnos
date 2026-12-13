/** A person's own choices, kept with their account so they follow them to another phone or computer. */
import { cookies } from "next/headers";
import { get, put } from "./box";
import { personId } from "./inbox";
import { tradeBySlug } from "./trades";

interface Prefs { trade: string; city: string }
const year = { path: "/", maxAge: 31_536_000, sameSite: "lax" as const };

export async function keepChoices(email: string, trade: string, city: string) {
  const prefs: Prefs = { trade: tradeBySlug(trade) ? trade : "", city: city.replace(/[^\p{L}\p{N} .'-]/gu, "").trim().slice(0, 60) };
  const jar = await cookies();
  if (prefs.trade) jar.set("earnos_trade", prefs.trade, year);
  if (prefs.city) jar.set("earnos_city", prefs.city, year);
  if (email) await put(`prefs/${personId(email)}.json`, prefs);
}

/** Called at sign-in: what was chosen before is put back in this browser. */
export async function restoreChoices(email: string) {
  try {
    const prefs = await get<Prefs>(`prefs/${personId(email)}.json`);
    if (!prefs) return;
    const jar = await cookies();
    if (tradeBySlug(prefs.trade)) jar.set("earnos_trade", prefs.trade, year);
    if (prefs.city) jar.set("earnos_city", prefs.city, year);
  } catch { /* sign-in must not fail because a preference could not be read */ }
}
