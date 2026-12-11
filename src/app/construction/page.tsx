import { getPlace } from "@/lib/place";
import { OppList, parseFilters } from "@/components/OppList";
export const dynamic = "force-dynamic";
export const metadata = { title: "Construction tenders" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (<><h1>Construction tenders</h1>
    <p className="lede">Civil works and infrastructure notices from the Pakistan Public Procurement Regulatory Authority portal.</p>
    <div className="notice"><strong>Read this first.</strong> These are public-sector notices. Whether <em>you</em> can bid depends on registration, experience and the tender documents. We do not claim any private subcontracting opening here.</div>
    <OppList base="/construction" fixedModule="construction" filters={{ ...parseFilters(await searchParams), country: (await getPlace())?.country }} itemBase="/opportunities" /></>);
}
