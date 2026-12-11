import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

/** Pictures and videos the owner uploads, kept as files next to the database (not inside it). */
export const MAX_PICTURE_BYTES = 8_000_000;
export const MAX_VIDEO_BYTES = 100_000_000;
export const uploadDir = () => process.env.VERCEL ? path.join(os.tmpdir(), "earnos-uploads") : path.join(path.dirname(process.env.HUB_DB_PATH || path.join(process.cwd(), "data", "hub.db")), "uploads");
export const TYPES = { jpg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", webm: "video/webm" } as const;
export const NAME = /^[0-9a-f-]{36}\.(jpg|png|gif|webp|mp4|webm)$/;

/** The kind is read from the file's first bytes, never from its name or what the browser claims. */
export function kindOf(b: Buffer): keyof typeof TYPES | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 4).toString("hex") === "89504e47") return "png";
  if (b.subarray(0, 4).toString() === "GIF8") return "gif";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "webp";
  if (b.subarray(4, 8).toString() === "ftyp") return "mp4";
  if (b.subarray(0, 4).toString("hex") === "1a45dfa3") return "webm";
  return null;
}

export function saveUpload(bytes: Buffer, wanted: "picture" | "video"): string {
  const kind = kindOf(bytes);
  const isVideo = kind === "mp4" || kind === "webm";
  if (!kind || isVideo !== (wanted === "video")) throw new Error(wanted === "video" ? "That is not an MP4 or WEBM video" : "That is not a JPG, PNG, GIF or WEBP picture");
  if (bytes.length > (isVideo ? MAX_VIDEO_BYTES : MAX_PICTURE_BYTES)) throw new Error(isVideo ? "Video is too large (limit 100 MB)" : "Picture is too large (limit 8 MB)");
  const name = `${crypto.randomUUID()}.${kind}`;
  fs.mkdirSync(uploadDir(), { recursive: true });
  fs.writeFileSync(path.join(uploadDir(), name), bytes);
  return `/media/${name}`;
}
export function removeUpload(url: string | null) {
  const name = url?.startsWith("/media/") ? url.slice(7) : "";
  if (NAME.test(name)) fs.rmSync(path.join(uploadDir(), name), { force: true });
}

/** A video link we can play: YouTube (shown in its privacy-friendly player) or a direct .mp4/.webm address. */
export function videoLink(raw: string): string {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { throw new Error("Video link must start with https://"); }
  if (u.protocol !== "https:") throw new Error("Video link must start with https://");
  const id = u.hostname === "youtu.be" ? u.pathname.slice(1) : /(^|\.)youtube\.com$/.test(u.hostname) ? u.searchParams.get("v") ?? /^\/(?:shorts|embed)\/([^/]+)/.exec(u.pathname)?.[1] ?? "" : null;
  if (id !== null) {
    if (!/^[\w-]{11}$/.test(id)) throw new Error("That YouTube link has no video in it");
    return `https://www.youtube-nocookie.com/embed/${id}`;
  }
  if (!/\.(mp4|webm)$/i.test(u.pathname)) throw new Error("Use a YouTube link or a link ending in .mp4 or .webm");
  return u.toString();
}
