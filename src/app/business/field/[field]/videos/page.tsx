import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { fieldBySlug } from "@/lib/fields";
import { videosFor } from "@/lib/social";
import { readPrefs } from "@/lib/prefs";
import { getPlace } from "@/lib/place";
import { Watch } from "@/components/Watch";

export const dynamic = "force-dynamic";
export const metadata = { title: "Videos for this field" };

export default async function Page({ params }: { params: Promise<{ field: string }> }) {
  const field = fieldBySlug((await params).field);
  if (!field) notFound();
  const jar = await cookies(), prefs = readPrefs((n) => jar.get(n)?.value), country = (await getPlace())?.country;
  const lists = await Promise.all(field.trades.map((slug) => videosFor(slug, false, 24, country, prefs)));
  // taken in turn from each business, each video once
  const seen = new Set<string>(), videos = [];
  for (let i = 0; i < 24 && videos.length < 16; i++) for (const list of lists) { const v = list[i]; if (v && !v.short && !seen.has(v.id) && videos.length < 16) { seen.add(v.id); videos.push(v); } }
  return (<>
    <h1>Videos for {field.name.toLowerCase()}</h1>
    {videos.length === 0 ? <div className="card empty">The videos did not load just now. <Link href="/feed">Open the feed</Link></div> : <Watch videos={videos} />}
  </>);
}
