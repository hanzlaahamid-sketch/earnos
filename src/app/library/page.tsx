import { getDb } from "@/lib/db";
import { published, listPosts } from "@/lib/library";
import { isOwner } from "@/lib/auth";
import { ActionForm } from "@/components/ActionForm";
import { PostForm } from "@/components/PostForm";
import { Share } from "@/components/Share";
import { removePost, publishPost, publishItem } from "../earnos/work-actions";
import { Icon } from "@/components/Icon";
export const dynamic = "force-dynamic";
export const metadata = { title: "Posts" };

export default async function Page() {
  const owner = await isOwner(); const db = getDb();
  const posts = listPosts(db, owner, "post"), pictures = published(db);
  return (<><h1>Posts</h1>
    {owner && <PostForm />}
    {posts.length === 0 && pictures.length === 0 && <div className="card empty">Nothing posted yet.</div>}
    <div className="grid" style={{ marginTop: 18 }}>{posts.map((p) => (
      <article className="card" key={p.id}>
        <h2 style={{ marginTop: 0 }}>{p.title}</h2>
        {p.draft === 1 && <p><span className="badge b-warn">Draft: only you can see this</span></p>}
        {p.video && (p.video.startsWith("https://www.youtube-nocookie.com/")
          ? <iframe className="player" src={p.video} title={p.title} allow="encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
          : <video className="player" src={p.video} controls preload="metadata" />)}
        {/* eslint-disable-next-line @next/next/no-img-element -- owner's own picture or link */}
        {p.image && <img src={p.image} alt="" style={{ maxWidth: "100%", borderRadius: 10 }} referrerPolicy="no-referrer" />}
        {p.body && <p style={{ whiteSpace: "pre-wrap" }}>{p.body}</p>}
        {owner && <div className="row">
          {p.draft === 1 && <ActionForm action={publishPost.bind(null, p.id)}><button>Publish</button></ActionForm>}
          <ActionForm action={removePost.bind(null, p.id)}><button className="ghost">Remove</button></ActionForm></div>}
        {owner && p.draft === 0 && <Share id={p.id} title={p.title} body={p.body} />}
      </article>))}</div>
    {pictures.length > 0 && <><h2>Free pictures</h2><p className="meta">Each marked CC0 or public domain by its source, which is linked.</p><div className="plates">{pictures.map((p) => (
      <figure className="card shot" key={p.id}>
        {/* eslint-disable-next-line @next/next/no-img-element -- remote pictures from many hosts */}
        <img src={p.image} alt={p.title} loading="lazy" referrerPolicy="no-referrer" />
        <figcaption className="meta">{p.title} · {p.license}{p.creator ? ` · ${p.creator}` : ""} · <a href={p.page} target="_blank" rel="noopener noreferrer">Source <Icon name="external" size={13} /></a></figcaption>
        {owner && <ActionForm action={publishItem.bind(null, p.id, false)}><button className="ghost">Unpublish</button></ActionForm>}
      </figure>))}</div></>}</>);
}
