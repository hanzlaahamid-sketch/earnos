import Link from "next/link";
import { getDb } from "@/lib/db";
import { listPosts } from "@/lib/library";
import { isOwner } from "@/lib/auth";
import { PostForm } from "@/components/PostForm";
export const dynamic = "force-dynamic";
export const metadata = { title: "Blog" };

export default async function Page() {
  const owner = await isOwner();
  const articles = listPosts(getDb(), owner, "blog");
  return (<><h1>Blog</h1><p className="lede">Notes on finding work, bidding and winning clients.</p>
    {owner && <details className="card" style={{ marginBottom: 18 }}><summary>Write a new article</summary><PostForm kind="blog" /></details>}
    {articles.length === 0 ? <div className="card empty">No articles yet.</div> : <div className="grid">{articles.map((a) => (
      <Link key={a.id} href={`/blog/${a.id}`} className="card opp">
        <div className="t">{a.title}</div>
        {a.draft === 1 && <span className="badge b-warn">Draft</span>}
        <p className="meta">{(a.body ?? "").slice(0, 180)}{(a.body ?? "").length > 180 ? "…" : ""}</p>
      </Link>))}</div>}</>);
}
