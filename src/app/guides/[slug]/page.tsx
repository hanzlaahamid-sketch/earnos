import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIDES, guideBySlug, faqJson } from "@/lib/guides";
import { Icon } from "@/components/Icon";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const g = guideBySlug((await params).slug);
  return g ? { title: g.title, description: g.description, alternates: { canonical: `/guides/${g.slug}` }, openGraph: { title: g.title, description: g.description, type: "article" } } : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const g = guideBySlug((await params).slug);
  if (!g) notFound();
  return (
    <article className="guide">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJson(g) }} />
      <p className="meta"><Link href="/guides"><Icon name="back" size={14} /> All guides</Link></p>
      <h1>{g.title}</h1>
      <p className="lede">{g.answer}</p>
      {g.sections.map(([heading, points]) => <section key={heading}><h2>{heading}</h2><ul>{points.map((p) => <li key={p}>{p}</li>)}</ul></section>)}
      <h2>Common questions</h2>
      {g.faq.map(([q, a]) => <section key={q}><h3>{q}</h3><p>{a}</p></section>)}
      <p className="row">{g.next.map(([href, label], i) => <Link key={href} className={i ? "btn ghost" : "btn"} href={href}>{label}</Link>)}</p>
      <h2>Read next</h2>
      <ul>{GUIDES.filter((x) => x.slug !== g.slug).map((x) => <li key={x.slug}><Link href={`/guides/${x.slug}`}>{x.title}</Link></li>)}</ul>
    </article>
  );
}
