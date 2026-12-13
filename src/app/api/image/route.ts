import { isOwner } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { save } from "@/lib/sync";
import { after } from "next/server";
import { todayPKT } from "@/lib/today";
import { makePicture, fastPictures, DAILY_PICTURES } from "@/lib/cloudflare-image";
import { enhance } from "@/lib/enhance";

export const maxDuration = 90;
const reply = (body: object, status = 200) => Response.json(body, { status });

/** One fast picture. Owner only, from this site's own pages, and no more than the daily cap. */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return reply({ message: "Request refused" }, 403);
  if (!(await isOwner())) return reply({ message: "Sign in first" }, 401);
  if (!fastPictures()) return reply({ message: "Fast pictures are not set up" }, 404);
  const { prompt, look, shape } = (await request.json().catch(() => ({}))) as { prompt?: string; look?: string; shape?: number };
  if (!prompt?.trim()) return reply({ message: "Describe the picture first" }, 400);
  const d = getDb(), key = `pictures_${todayPKT(new Date())}`;
  const used = Number((d.prepare("SELECT value FROM app_settings WHERE key=?").get(key) as { value: string } | undefined)?.value ?? 0);
  if (used >= DAILY_PICTURES) return reply({ message: `That is all ${DAILY_PICTURES} pictures for today.` }, 429);
  try {
    const better = await enhance(prompt.trim().slice(0, 500), String(look ?? "").slice(0, 120));
    const image = await makePicture(better, process.env, fetch, Number(shape) || 0);
    d.prepare("INSERT INTO app_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(key, String(used + 1));
    after(async () => { try { await save(); } catch (e) { console.error((e as Error).message); } });
    return reply({ image, left: DAILY_PICTURES - used - 1 });
  } catch (e) { return reply({ message: (e as Error).message }, 502); }
}
