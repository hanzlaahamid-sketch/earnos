"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function PostForm({ kind = "post" }: { kind?: "post" | "blog" }) {
  const router = useRouter();
  const [state, setState] = useState<{ busy?: boolean; ok?: boolean; message?: string }>({});
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setState({ busy: true, message: "Uploading… a video can take a minute" });
    try {
      const res = await fetch("/api/post", { method: "POST", body: new FormData(form) });
      const r = (await res.json()) as { ok: boolean; message: string };
      setState(r);
      if (r.ok) { form.reset(); router.refresh(); }
    } catch { setState({ ok: false, message: "The upload did not finish. Try a smaller file." }); }
  }
  return (
    <form className="card" onSubmit={send}>
      <h2 style={{ marginTop: 0 }}>{kind === "blog" ? "Write an article" : "Write a post"}</h2>
      <input type="hidden" name="kind" value={kind} />
      <label htmlFor="p-title">Title</label><input id="p-title" name="title" className="wide" required />
      <label htmlFor="p-body">Words</label><textarea id="p-body" name="body" className="wide" rows={kind === "blog" ? 14 : 4} />
      <div className="fields">
        <div><label htmlFor="p-pic">Picture (up to 8 MB)</label><input id="p-pic" name="picture" type="file" accept="image/jpeg,image/png,image/webp,image/gif" /></div>
        <div><label htmlFor="p-link">…or picture link</label><input id="p-link" name="link" type="url" placeholder="https://" /></div>
        <div><label htmlFor="p-video">Video, MP4 or WEBM (up to 100 MB)</label><input id="p-video" name="video" type="file" accept="video/mp4,video/webm" /></div>
        <div><label htmlFor="p-vlink">…or YouTube / video link</label><input id="p-vlink" name="videoLink" type="url" placeholder="https://" /></div>
      </div>
      <p className="meta">Only post what you made or have permission to use. Visitors can see it.</p>
      <button disabled={state.busy}>{state.busy ? "Posting…" : "Post"}</button>
      <p aria-live="polite" className={state.ok === false ? "msg bad" : "msg"}>{state.message}</p>
    </form>
  );
}
