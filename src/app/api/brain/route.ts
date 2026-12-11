import { cookies } from "next/headers";
import { save } from "@/lib/sync";
import { revalidatePath } from "next/cache";
import { isOwner } from "@/lib/auth";
import { getPlace } from "@/lib/place";
import { runBrain, runBrainWithFiles } from "@/lib/brain/run";
import { saveUpload, kindOf, TYPES, MAX_PICTURE_BYTES, MAX_VIDEO_BYTES } from "@/lib/uploads";

export const maxDuration = 120;
const reply = (ok: boolean, message: string, status = ok ? 200 : 400) => Response.json({ ok, message }, { status });

/** One chat message, with optional photos or videos. Owner only, and only from this site's own pages. */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return reply(false, "Request refused", 403);
  if (!(await isOwner())) return reply(false, "Sign in first", 401);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_VIDEO_BYTES + 3 * MAX_PICTURE_BYTES) return reply(false, "Those files are too large together", 413);
  try {
    const fd = await request.formData();
    const message = String(fd.get("message") ?? "").trim().slice(0, 600);
    const picked = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 4);
    if (!message && !picked.length) return reply(false, "Type something first");
    if (picked.length) {
      const files = [];
      for (const f of picked) {
        const bytes = Buffer.from(await f.arrayBuffer());
        const kind = kindOf(bytes);
        if (!kind) throw new Error(`${f.name}: only JPG, PNG, GIF, WEBP, MP4 and WEBM files`);
        const video = kind === "mp4" || kind === "webm";
        files.push({ url: saveUpload(bytes, video ? "video" : "picture"), mime: TYPES[kind], data: video ? undefined : bytes.toString("base64") });
      }
      await runBrainWithFiles(message, files);
    } else {
      const theme = await runBrain(message, await getPlace());
      if (theme) (await cookies()).set("theme", theme, { path: "/", maxAge: 31_536_000, sameSite: "lax" });
    }
    await save();
    revalidatePath("/", "layout");
    return reply(true, "Done");
  } catch (e) {
    return reply(false, (e as Error).message);
  }
}
