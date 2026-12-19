import { cookies } from "next/headers";
import { who, fromHere, reply } from "@/lib/who";
import { answer } from "@/lib/ask";
import { tradeBySlug } from "@/lib/trades";
import { getPlace } from "@/lib/place";

export const maxDuration = 60;

/** A signed-in person's question, answered for their own work and place. */
export async function POST(request: Request) {
  if (!fromHere(request)) return reply({ ok: false, message: "Request refused" }, 403);
  const { id } = await who();
  if (!id) return reply({ ok: false, message: "Sign in to ask" }, 401);
  try {
    const sent = (await request.json()) as { question?: unknown; plan?: unknown; history?: unknown; custom?: unknown };
    const question = String(sent.question ?? "");
    const jar = await cookies(), place = await getPlace();
    const city = decodeURIComponent(jar.get("earnos_city")?.value ?? "") || place?.city;
    const r = await answer(id, question, { trade: tradeBySlug(jar.get("earnos_trade")?.value ?? "")?.name, city, country: place?.name }, undefined, undefined, sent.plan === true, sent.history, sent.custom);
    return reply({ ok: true, ...r });
  } catch (e) {
    return reply({ ok: false, message: (e as Error).message }, 400);
  }
}
