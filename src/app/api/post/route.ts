import { revalidatePath } from "next/cache";
import { isOwner } from "@/lib/auth";
import { save } from "@/lib/sync";
import { getDb, audit } from "@/lib/db";
import { addPost } from "@/lib/library";
import { saveUpload, removeUpload, videoLink, MAX_PICTURE_BYTES, MAX_VIDEO_BYTES } from "@/lib/uploads";

const reply = (ok: boolean, message: string, status = ok ? 200 : 400) => Response.json({ ok, message }, { status });

/** Creates a post with an optional picture or video. Owner only, and only from this site's own pages. */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return reply(false, "Request refused", 403);
  if (!(await isOwner())) return reply(false, "Sign in first", 401);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_VIDEO_BYTES + MAX_PICTURE_BYTES + 100_000) return reply(false, "Upload is too large", 413);
  let image: string | null = null, video: string | null = null;
  try {
    const fd = await request.formData();
    const text = (k: string) => String(fd.get(k) ?? "");
    const bytes = async (k: string) => { const f = fd.get(k); return f instanceof File && f.size ? Buffer.from(await f.arrayBuffer()) : null; };
    const picture = await bytes("picture"), clip = await bytes("video");
    video = clip ? saveUpload(clip, "video") : text("videoLink").trim() ? videoLink(text("videoLink")) : null;
    image = picture ? saveUpload(picture, "picture") : text("link").trim() || null;
    addPost(getDb(), { title: text("title"), body: text("body"), image: image ?? "", video: video ?? "", kind: text("kind") });
    audit("post_created", { video: !!video, picture: !!image }, "owner");
    await save();
    revalidatePath("/library");
    revalidatePath("/blog");
    return reply(true, "Posted.");
  } catch (e) {
    removeUpload(image); removeUpload(video); // do not keep files for a post that was refused
    return reply(false, (e as Error).message);
  }
}
