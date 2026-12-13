import { who, fromHere, reply } from "@/lib/who";
import { saveProfile } from "@/lib/inbox";

export async function POST(request: Request) {
  if (!fromHere(request)) return reply({ ok: false, message: "Request refused" }, 403);
  const { id } = await who();
  if (!id) return reply({ ok: false, message: "Sign in first" }, 401);
  try {
    const saved = await saveProfile(id, (await request.json()) as Record<string, unknown>);
    const res = reply({ ok: true, ...saved });
    // the chosen colour is applied to the buttons you see
    res.headers.append("set-cookie", `earnos_accent=${encodeURIComponent(saved.colour)}; Path=/; Max-Age=31536000; SameSite=Lax`);
    return res;
  } catch (e) {
    return reply({ ok: false, message: (e as Error).message }, 400);
  }
}
