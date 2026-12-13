import { models, pictures, SITES } from "@/lib/resources";
import { Models } from "@/components/Models";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata = { title: "Free stuff", description: "Free 3D models to view and download, public domain pictures, and good free sites for icons, fonts, video and tools." };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 60);
  const [found, photos] = await Promise.all([models(q || "building"), pictures(q || "business")]);
  return (<>
    <h1>Free stuff</h1>
    <p className="lede">Turn 3D models around, get public domain pictures, and find the good free sites. Check the licence before you use something in paid work.</p>
    <form className="filters" action="/resources" role="search">
      <div style={{ flex: "1 1 260px" }}><label htmlFor="rq">Find a model or picture</label><input id="rq" name="q" className="wide" defaultValue={q} placeholder="chair, shop, car, mosque…" /></div>
      <button type="submit">Search</button>
    </form>
    <h2>3D models</h2>
    {found.length ? <Models list={found} /> : <div className="card empty">No models came back. Try another word.</div>}
    <h2>Pictures, free for any use</h2>
    {photos.length ? <div className="shelf">{photos.map((p) => <a key={p.page} className="item" href={p.page} target="_blank" rel="noopener noreferrer">
      {/* eslint-disable-next-line @next/next/no-img-element -- remote pictures from many hosts */}
      <img src={p.image} alt={p.title} loading="lazy" referrerPolicy="no-referrer" /><strong>{p.title}</strong><span>{p.license}</span>
    </a>)}</div> : <div className="card empty">No pictures came back. Try another word.</div>}
    <h2>Good free sites</h2>
    <div className="sites">{SITES.map(([group, sites]) => <section key={group} className="panel"><h2>{group}</h2><ul>{sites.map(([name, url, what]) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer"><strong>{name} <Icon name="external" size={12} /></strong><span>{what}</span></a></li>)}</ul></section>)}</div>
  </>);
}
