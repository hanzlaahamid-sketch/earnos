import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { recentTenders } from "./queries";
import { getPlace } from "./place";
import { tradeBySlug } from "./trades";
import { fit } from "./fit";
import { newFrom } from "./visit";

/** Tenders first collected after the visitor's previous visit, narrowed to their work if they chose one. */
export const newSince = cache(async () => {
  const jar = await cookies();
  const from = newFrom(jar.get("earnos_visit")?.value ?? "");
  if (from === null) return [];
  const rows = recentTenders({ country: (await getPlace())?.country, since: new Date(from).toISOString(), limit: 100 });
  const trade = tradeBySlug(jar.get("earnos_trade")?.value ?? "");
  // a notice suits the trade when its title or category says so, not merely because it is new
  return trade ? rows.filter((o) => fit(o, trade).reasons.some((r) => r.startsWith("title mentions") || r.startsWith("listed as"))) : rows;
});
