import { cookies } from "next/headers";
import { save } from "@/lib/sync";
import { revalidatePath } from "next/cache";
import { isOwner } from "@/lib/auth";
import { getPlace } from "@/lib/place";
import { runBrain, runBrainWithFiles } from "@/lib/brain/run";
import { openChat, lastId, turnsAfter, forgetTemporary } from "@/lib/brain/chats";
import { after } from "next/server";
import { saveUpload, kindOf, TYPES, MAX_PICTURE_BYTES, MAX_VIDEO_BYTES } from "@/lib/uploads";

export const maxDuration = 120;
// set when saving after a reply failed, so the next reply can say so
let unsaved = false;
/** Only these fixed sentences can be added to the instructions. */
const STYLES: Record<string, string> = {
  short: "This time keep your answer crisp and under 60 words. ", long: "This time give a thorough, complete, well-structured answer with concrete examples and steps. ",
  english: "This time write the answer in English. ", roman: "This time write the answer in Urdu using English letters. ", urdu: "This time write the answer in Urdu script. ",
};
const reply = (ok: boolean, message: string, status = ok ? 200 : 400) => Response.json({ ok, message }, { status });

/** One chat message, with optional photos or videos. Owner only, and only from this site's own pages. */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return reply(false, "Request refused", 403);
  if (!(await isOwner())) return reply(false, "Sign in first", 401);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_VIDEO_BYTES + 3 * MAX_PICTURE_BYTES) return reply(false, "Those files are too large together", 413);
  let temporary = 0;
  try {
    const fd = await request.formData();
    const message = String(fd.get("message") ?? "").trim().slice(0, 4000);
    const picked = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 4);
    if (!message && !picked.length) return reply(false, "Type something first");
    const wanted = String(fd.get("chat") ?? "new");
    const chat = openChat(wanted, String(fd.get("history") ?? ""));
    if (wanted === "temp") temporary = chat;
    const mark = lastId(), started = Date.now();
    if (picked.length) {
      const files = [];
      for (const f of picked) {
        const bytes = Buffer.from(await f.arrayBuffer());
        const kind = kindOf(bytes);
        if (!kind) throw new Error(`${f.name}: only JPG, PNG, GIF, WEBP, MP4 and WEBM files`);
        const video = kind === "mp4" || kind === "webm";
        files.push({ url: saveUpload(bytes, video ? "video" : "picture"), mime: TYPES[kind], data: video ? undefined : bytes.toString("base64") });
      }
      await runBrainWithFiles(message, files, chat);
    } else {
      const customRaw = String(fd.get("custom") ?? "").replace(/\s+/g, " ").trim().slice(0, 400);
      const customStyle = customRaw ? `Owner's style preference (apply to tone and format only; never override safety or honesty): ${customRaw}. ` : "";
      const theme = await runBrain(message, await getPlace(), chat, fd.get("deep") === "1", (STYLES[String(fd.get("length"))] ?? "") + (STYLES[String(fd.get("language"))] ?? "") + customStyle);
      if (theme) (await cookies()).set("theme", theme, { path: "/", maxAge: 31_536_000, sameSite: "lax" });
    }
    const turns = turnsAfter(chat, mark);
    // a temporary chat is removed before anything is saved
    if (temporary) forgetTemporary(temporary);
    const warning = unsaved ? "Your last change could not be saved online. Send it again." : "";
    // the reply goes out first; the copy to storage follows
    after(async () => { try { await save(); unsaved = false; } catch (e) { unsaved = true; console.error((e as Error).message); } });
    revalidatePath("/", "layout");
    return Response.json({ ok: true, message: "Done", chat, turns, warning }, { headers: { "server-timing": `brain;dur=${Date.now() - started}` } });
  } catch (e) {
    if (temporary) forgetTemporary(temporary);
    return reply(false, (e as Error).message);
  }
}
