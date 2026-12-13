import { fromHere, reply } from "@/lib/who";
import { report } from "@/lib/stuck";

/** Open to everyone: Brain works without an account, so reporting that it failed must too. */
export async function POST(request: Request) {
  if (!fromHere(request)) return reply({ ok: false }, 403);
  if (Number(request.headers.get("content-length") ?? 0) > 2000) return reply({ ok: false }, 413);
  try {
    const sent = (await request.json()) as { said?: unknown; got?: unknown };
    return reply({ ok: await report(String(sent.said ?? "").slice(0, 500), String(sent.got ?? "").slice(0, 300)) });
  } catch {
    return reply({ ok: false }, 400);
  }
}
