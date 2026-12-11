import type { DatabaseSync } from "node:sqlite";

/** Pictures marked CC0 or public domain on Openverse. Nothing is public until the owner presses Publish. */
export interface LibraryItem { id: number; title: string; image: string; creator: string | null; license: string; page: string; published: number }

export const openverseUrl = (query: string) => `https://api.openverse.org/v1/images/?${new URLSearchParams({ q: query, license: "cc0,pdm", page_size: "8", mature: "false" })}`;

export function parseOpenverse(json: string) {
  const list = (JSON.parse(json) as { results?: unknown }).results;
  if (!Array.isArray(list)) throw new Error("The picture library's answer format has changed");
  const https = (u: unknown) => (typeof u === "string" && u.startsWith("https://") ? u : null);
  return (list as Record<string, unknown>[]).flatMap((r) => {
    const image = https(r.url), page = https(r.foreign_landing_url), license = String(r.license ?? "");
    if (!image || !page || !["cc0", "pdm"].includes(license)) return [];
    return [{ title: String(r.title ?? "Untitled").slice(0, 200), image, creator: typeof r.creator === "string" ? r.creator.slice(0, 120) : null, license: license === "cc0" ? "CC0" : "Public domain", page }];
  });
}

export function saveToLibrary(d: DatabaseSync, items: ReturnType<typeof parseOpenverse>): number[] {
  return items.map((i) => {
    d.prepare("INSERT OR IGNORE INTO library(title,image,creator,license,page,created_at) VALUES(?,?,?,?,?,?)").run(i.title, i.image, i.creator, i.license, i.page, new Date().toISOString());
    return (d.prepare("SELECT id FROM library WHERE image=?").get(i.image) as { id: number }).id;
  });
}
export const libraryItems = (d: DatabaseSync, ids: number[]) => ids.map((id) => d.prepare("SELECT * FROM library WHERE id=?").get(id) as unknown as LibraryItem | undefined).filter((x): x is LibraryItem => !!x);
export const published = (d: DatabaseSync) => d.prepare("SELECT * FROM library WHERE published=1 ORDER BY id DESC LIMIT 60").all() as unknown as LibraryItem[];
export const setPublished = (d: DatabaseSync, id: number, on: boolean) => { d.prepare("UPDATE library SET published=? WHERE id=?").run(on ? 1 : 0, id); };

/** Posts the owner writes themselves, or drafts the brain writes for the owner to approve. */
export interface Post { id: number; title: string; body: string | null; image: string | null; video: string | null; draft: number; kind: PostKind; created_at: string }
export type PostKind = "post" | "blog";
export function addPost(d: DatabaseSync, p: { title: string; body: string; image?: string; video?: string; draft?: boolean; kind?: string }) {
  const title = p.title.trim().slice(0, 150), body = p.body.replace(/\r\n/g, "\n").trim().slice(0, p.kind === "blog" ? 40_000 : 5000), image = (p.image ?? "").trim(), video = (p.video ?? "").trim();
  if (title.length < 2) throw new Error("Give your post a title");
  if (image && !/^(https:\/\/\S+|\/media\/[\w.-]+|data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+)$/.test(image)) throw new Error("Use a JPG, PNG, WEBP or GIF picture, or a link starting with https://");
  if (video && !/^(https:\/\/\S+|\/media\/[\w.-]+)$/.test(video)) throw new Error("Use an MP4 or WEBM file, or a video link");
  return Number(d.prepare("INSERT INTO posts(title,body,image,video,draft,kind,created_at) VALUES(?,?,?,?,?,?,?)").run(title, body || null, image || null, video || null, p.draft ? 1 : 0, p.kind === "blog" ? "blog" : "post", new Date().toISOString()).lastInsertRowid);
}
/** Visitors never get drafts. */
export const listPosts = (d: DatabaseSync, withDrafts = false, kind?: PostKind) => d.prepare(`SELECT * FROM posts WHERE (draft=0 OR ?=1) AND (?='' OR kind=?) ORDER BY id DESC LIMIT 60`).all(withDrafts ? 1 : 0, kind ?? "", kind ?? "") as unknown as Post[];
export const getPost = (d: DatabaseSync, id: number, withDrafts = false) => d.prepare("SELECT * FROM posts WHERE id=? AND (draft=0 OR ?=1)").get(id, withDrafts ? 1 : 0) as unknown as Post | undefined;
export const hidePost = (d: DatabaseSync, id: number) => Number(d.prepare("UPDATE posts SET draft=1 WHERE id=?").run(id).changes) > 0;
export const approvePost = (d: DatabaseSync, id: number) => { d.prepare("UPDATE posts SET draft=0 WHERE id=?").run(id); };
export function deletePost(d: DatabaseSync, id: number) {
  const p = d.prepare("SELECT image, video FROM posts WHERE id=?").get(id) as { image: string | null; video: string | null } | undefined;
  d.prepare("DELETE FROM posts WHERE id=?").run(id);
  return p;
}
