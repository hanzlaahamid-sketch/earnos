import { who, fromHere, reply } from "@/lib/who";
import { postNotice, cleanText } from "@/lib/inbox";

/** A notice that pops up for every visitor. Owner only. */
export async function POST(request: Request) {
  if (!fromHere(request)) return reply({ ok: false, message: "Request refused" }, 403);
  if (!(await who()).owner) return reply({ ok: false, message: "Owner only" }, 401);
  try {
    await postNotice(cleanText(((await request.json()) as { text?: unknown }).text).slice(0, 200));
    return reply({ ok: true });
  } catch (e) {
    return reply({ ok: false, message: (e as Error).message }, 400);
  }
}
