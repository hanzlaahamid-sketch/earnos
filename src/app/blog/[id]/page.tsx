import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getPost } from "@/lib/library";
import { isOwner } from "@/lib/auth";
import { ActionForm } from "@/components/ActionForm";
import { Share } from "@/components/Share";
import { publishPost, removePost } from "../../earnos/work-actions";
import { Icon } from "@/components/Icon";
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const owner = await isOwner();
  const id = Number((await params).id);
  const a = Number.isInteger(id) ? getPost(getDb(), id, owner) : undefined;
  if (!a || a.kind !== "blog") notFound();
  return (
    <article className="article">
      <p className="meta"><Link href="/blog"><Icon name="back" size={14} /> Blog</Link> · {new Date(a.created_at).toLocaleDateString("en-GB", { dateStyle: "long" })}</p>
      <h1>{a.title}</h1>
      {a.draft === 1 && <p><span className="badge b-warn">Draft: only you can see this</span></p>}
      {/* eslint-disable-next-line @next/next/no-img-element -- owner's own picture or link */}
      {a.image && <img src={a.image} alt="" style={{ maxWidth: "100%", borderRadius: 12 }} referrerPolicy="no-referrer" />}
      {a.video && (a.video.startsWith("https://www.youtube-nocookie.com/")
        ? <iframe className="player" src={a.video} title={a.title} allow="encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
        : <video className="player" src={a.video} controls preload="metadata" />)}
      <div className="text">{a.body}</div>
      {owner && <div className="row" style={{ marginTop: 24 }}>
        {a.draft === 1 && <ActionForm action={publishPost.bind(null, a.id)}><button>Publish</button></ActionForm>}
        <ActionForm action={removePost.bind(null, a.id)}><button className="ghost">Remove</button></ActionForm></div>}
      {owner && a.draft === 0 && <Share id={a.id} title={a.title} body={a.body} />}
    </article>
  );
}
